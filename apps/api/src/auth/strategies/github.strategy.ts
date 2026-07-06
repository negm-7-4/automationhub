import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, type Profile } from 'passport-github2';
import { AppConfig } from '../../config/app.config';
import type { OAuthProfile } from '../auth.service';

type GithubDone = (err: Error | null, user?: OAuthProfile) => void;

@Injectable()
export class GithubStrategy extends PassportStrategy(Strategy, 'github') {
  constructor(config: AppConfig) {
    super({
      clientID: config.get('GITHUB_CLIENT_ID') || 'disabled',
      clientSecret: config.get('GITHUB_CLIENT_SECRET') || 'disabled',
      callbackURL: `${config.get('API_URL')}/api/auth/github/callback`,
      scope: ['user:email'],
    });
  }

  validate(_accessToken: string, _refreshToken: string, profile: Profile, done: GithubDone): void {
    const email =
      profile.emails?.[0]?.value ?? `${profile.username ?? profile.id}@users.noreply.github.com`;
    const result: OAuthProfile = {
      provider: 'GITHUB',
      providerAccountId: profile.id,
      email,
      name: profile.displayName || profile.username || 'GitHub User',
      avatarUrl: profile.photos?.[0]?.value,
    };
    done(null, result);
  }
}
