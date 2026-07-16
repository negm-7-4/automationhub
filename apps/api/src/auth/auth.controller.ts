import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import {
  type AuthResultDto,
  loginSchema,
  type LoginInput,
  type MfaChallengeDto,
  type MfaSetupDto,
  mfaCodeSchema,
  type MfaCodeInput,
  mfaVerifySchema,
  type MfaVerifyInput,
  registerSchema,
  type RegisterInput,
} from '@automationhub/shared';
import { AppConfig } from '../config/app.config';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser, RequestWithContext } from '../common/types/request-context';
import { AuthService, type OAuthProfile } from './auth.service';
import { MfaService } from './mfa.service';
import { TokenService } from './token.service';
import { GithubOAuthGuard, GoogleOAuthGuard } from './guards/oauth.guards';

const REFRESH_COOKIE = 'refresh_token';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: TokenService,
    private readonly mfa: MfaService,
    private readonly config: AppConfig,
  ) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Create an account and its first workspace' })
  async register(
    @Body(new ZodValidationPipe(registerSchema)) dto: RegisterInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResultDto> {
    const result = await this.auth.register(dto, this.meta(req));
    return this.respondWithSession(res, result);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate with email and password' })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) dto: LoginInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResultDto | MfaChallengeDto> {
    const result = await this.auth.login(dto, this.meta(req));
    if ('mfaRequired' in result) return result;
    return this.respondWithSession(res, result);
  }

  @Public()
  @Post('mfa/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete an MFA login challenge with a TOTP code' })
  async mfaVerify(
    @Body(new ZodValidationPipe(mfaVerifySchema)) dto: MfaVerifyInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResultDto> {
    const result = await this.auth.verifyMfa(dto, this.meta(req));
    return this.respondWithSession(res, result);
  }

  @Post('mfa/setup')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate a TOTP secret for the current user' })
  mfaSetup(@CurrentUser() user: AuthenticatedUser): Promise<MfaSetupDto> {
    return this.mfa.setup(user.id);
  }

  @Post('mfa/enable')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Confirm the TOTP secret and switch MFA on' })
  async mfaEnable(
    @Body(new ZodValidationPipe(mfaCodeSchema)) dto: MfaCodeInput,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    await this.mfa.enable(user.id, dto.code);
  }

  @Post('mfa/disable')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Switch MFA off with a valid TOTP code' })
  async mfaDisable(
    @Body(new ZodValidationPipe(mfaCodeSchema)) dto: MfaCodeInput,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    await this.mfa.disable(user.id, dto.code);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate the refresh token and issue a new access token' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ accessToken: string; expiresIn: number }> {
    const raw = this.readRefreshCookie(req);
    if (!raw) throw new UnauthorizedException('Missing refresh token');
    const pair = await this.tokens.rotate(raw, this.meta(req));
    this.setRefreshCookie(res, pair.refreshToken);
    return { accessToken: pair.accessToken, expiresIn: pair.expiresIn };
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoke the current refresh token' })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    const raw = this.readRefreshCookie(req);
    if (raw) await this.tokens.revoke(raw);
    res.clearCookie(REFRESH_COOKIE, { path: '/' });
  }

  @Get('me')
  @ApiOperation({ summary: 'Current user and their organizations' })
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.me(user.id);
  }

  // --- Google OAuth --------------------------------------------------------

  @Public()
  @Get('google')
  @UseGuards(GoogleOAuthGuard)
  @ApiOperation({ summary: 'Start Google OAuth' })
  googleStart(): void {
    /* handled by guard redirect */
  }

  @Public()
  @Get('google/callback')
  @UseGuards(GoogleOAuthGuard)
  async googleCallback(@Req() req: RequestWithContext, @Res() res: Response): Promise<void> {
    await this.completeOAuth(req.user as unknown as OAuthProfile, req, res);
  }

  // --- GitHub OAuth --------------------------------------------------------

  @Public()
  @Get('github')
  @UseGuards(GithubOAuthGuard)
  @ApiOperation({ summary: 'Start GitHub OAuth' })
  githubStart(): void {
    /* handled by guard redirect */
  }

  @Public()
  @Get('github/callback')
  @UseGuards(GithubOAuthGuard)
  async githubCallback(@Req() req: RequestWithContext, @Res() res: Response): Promise<void> {
    await this.completeOAuth(req.user as unknown as OAuthProfile, req, res);
  }

  // --- helpers -------------------------------------------------------------

  private async completeOAuth(profile: OAuthProfile, req: Request, res: Response): Promise<void> {
    const user = await this.auth.validateOAuthUser(profile);
    const result = await this.auth.issueSessionFor(user.id, this.meta(req));
    this.setRefreshCookie(res, result.refreshToken);
    const url = new URL('/auth/callback', this.config.get('WEB_URL'));
    url.searchParams.set('access_token', result.accessToken);
    url.searchParams.set('expires_in', String(result.expiresIn));
    res.redirect(url.toString());
  }

  private respondWithSession(
    res: Response,
    result: AuthResultDto & { refreshToken: string },
  ): AuthResultDto {
    this.setRefreshCookie(res, result.refreshToken);
    const { refreshToken: _omit, ...body } = result;
    return body;
  }

  private setRefreshCookie(res: Response, token: string): void {
    res.cookie(REFRESH_COOKIE, token, {
      httpOnly: true,
      secure: this.config.isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: this.config.get('JWT_REFRESH_TTL') * 1000,
    });
  }

  private readRefreshCookie(req: Request): string | undefined {
    const cookies = (req as Request & { cookies?: Record<string, string> }).cookies;
    return cookies?.[REFRESH_COOKIE];
  }

  private meta(req: Request) {
    return { userAgent: req.headers['user-agent'], ip: req.ip };
  }
}
