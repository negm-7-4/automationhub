import { type ExecutionContext, Injectable, NotFoundException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AppConfig } from '../../config/app.config';

/** AuthGuard('google') that 404s when Google OAuth is not configured. */
@Injectable()
export class GoogleOAuthGuard extends AuthGuard('google') {
  constructor(private readonly config: AppConfig) {
    super();
  }
  canActivate(context: ExecutionContext) {
    if (!this.config.googleOAuthEnabled)
      throw new NotFoundException('Google OAuth is not configured');
    return super.canActivate(context);
  }
}

/** AuthGuard('github') that 404s when GitHub OAuth is not configured. */
@Injectable()
export class GithubOAuthGuard extends AuthGuard('github') {
  constructor(private readonly config: AppConfig) {
    super();
  }
  canActivate(context: ExecutionContext) {
    if (!this.config.githubOAuthEnabled)
      throw new NotFoundException('GitHub OAuth is not configured');
    return super.canActivate(context);
  }
}
