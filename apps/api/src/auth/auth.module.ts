import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { MfaService } from './mfa.service';
import { TokenService } from './token.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { GoogleStrategy } from './strategies/google.strategy';
import { GithubStrategy } from './strategies/github.strategy';
import { GithubOAuthGuard, GoogleOAuthGuard } from './guards/oauth.guards';

@Module({
  imports: [PassportModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [
    AuthService,
    MfaService,
    TokenService,
    JwtStrategy,
    GoogleStrategy,
    GithubStrategy,
    GoogleOAuthGuard,
    GithubOAuthGuard,
  ],
  exports: [AuthService, TokenService],
})
export class AuthModule {}
