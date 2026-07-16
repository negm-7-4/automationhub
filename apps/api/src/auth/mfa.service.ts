import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as OTPAuth from 'otpauth';
import type { MfaSetupDto } from '@automationhub/shared';
import { AppConfig } from '../config/app.config';
import { CryptoService } from '../common/crypto.service';
import { PrismaService } from '../prisma/prisma.service';
import type { EncryptedPayload } from '../common/utils/crypto.util';

const ISSUER = 'AutomationHub';
const MFA_TOKEN_TTL_SECONDS = 300;

interface MfaTokenPayload {
  sub: string;
  scope: 'mfa';
}

/**
 * TOTP (RFC 6238) second factor. Secrets are stored AES-256-GCM encrypted and
 * never leave the server after the initial provisioning response. The login
 * challenge is a short-lived signed token proving the password step succeeded.
 */
@Injectable()
export class MfaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly jwt: JwtService,
    private readonly config: AppConfig,
  ) {}

  /** Generate and store a pending (not yet enabled) secret for the user. */
  async setup(userId: string): Promise<MfaSetupDto> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.totpEnabled) {
      throw new BadRequestException('MFA is already enabled — disable it first');
    }

    const secret = new OTPAuth.Secret({ size: 20 });
    const totp = this.buildTotp(user.email, secret);
    const encrypted = this.crypto.encrypt(secret.base32);

    await this.prisma.user.update({
      where: { id: userId },
      data: { totpSecret: encrypted as unknown as object },
    });

    return { secret: secret.base32, otpauthUrl: totp.toString() };
  }

  /** Verify a code against the pending secret and switch MFA on. */
  async enable(userId: string, code: string): Promise<void> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.totpEnabled) throw new BadRequestException('MFA is already enabled');
    if (!user.totpSecret) throw new BadRequestException('Run MFA setup first');
    if (!this.verifyCode(user.email, user.totpSecret as unknown as EncryptedPayload, code)) {
      throw new UnauthorizedException('Invalid authenticator code');
    }
    await this.prisma.user.update({ where: { id: userId }, data: { totpEnabled: true } });
  }

  /** Turn MFA off (requires a valid current code). */
  async disable(userId: string, code: string): Promise<void> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.totpEnabled || !user.totpSecret) {
      throw new BadRequestException('MFA is not enabled');
    }
    if (!this.verifyCode(user.email, user.totpSecret as unknown as EncryptedPayload, code)) {
      throw new UnauthorizedException('Invalid authenticator code');
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { totpEnabled: false, totpSecret: null as unknown as object },
    });
  }

  /** Issue the short-lived challenge token after a successful password step. */
  issueChallengeToken(userId: string): string {
    const payload: MfaTokenPayload = { sub: userId, scope: 'mfa' };
    return this.jwt.sign(payload, {
      secret: this.config.get('JWT_ACCESS_SECRET'),
      expiresIn: MFA_TOKEN_TTL_SECONDS,
    });
  }

  /** Validate challenge token + TOTP code; returns the user id when valid. */
  async verifyChallenge(mfaToken: string, code: string): Promise<string> {
    let payload: MfaTokenPayload;
    try {
      payload = this.jwt.verify<MfaTokenPayload>(mfaToken, {
        secret: this.config.get('JWT_ACCESS_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('MFA session expired — sign in again');
    }
    if (payload.scope !== 'mfa') throw new UnauthorizedException('Invalid MFA token');

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user?.totpEnabled || !user.totpSecret) {
      throw new UnauthorizedException('MFA is not enabled for this account');
    }
    if (!this.verifyCode(user.email, user.totpSecret as unknown as EncryptedPayload, code)) {
      throw new UnauthorizedException('Invalid authenticator code');
    }
    return user.id;
  }

  // --- internals -------------------------------------------------------------

  private buildTotp(email: string, secret: OTPAuth.Secret): OTPAuth.TOTP {
    return new OTPAuth.TOTP({
      issuer: ISSUER,
      label: email,
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
      secret,
    });
  }

  private verifyCode(email: string, encrypted: EncryptedPayload, code: string): boolean {
    const base32 = this.crypto.decrypt(encrypted);
    const totp = this.buildTotp(email, OTPAuth.Secret.fromBase32(base32));
    // window 1 tolerates ±30s clock drift between server and phone.
    return totp.validate({ token: code, window: 1 }) !== null;
  }
}
