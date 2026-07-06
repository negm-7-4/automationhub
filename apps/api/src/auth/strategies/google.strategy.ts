import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, type Profile, type VerifyCallback } from 'passport-google-oauth20';
import { AppConfig } from '../../config/app.config';
import type { OAuthProfile } from '../auth.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(config: AppConfig) {
    super({
      clientID: config.get('GOOGLE_CLIENT_ID') || 'disabled',
      clientSecret: config.get('GOOGLE_CLIENT_SECRET') || 'disabled',
      callbackURL: `${config.get('API_URL')}/api/auth/google/callback`,
      scope: ['email', 'profile'],
    });
  }

  validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
    done: VerifyCallback,
  ): void {
    const result: OAuthProfile = {
      provider: 'GOOGLE',
      providerAccountId: profile.id,
      email: profile.emails?.[0]?.value ?? '',
      name: profile.displayName || profile.username || 'Google User',
      avatarUrl: profile.photos?.[0]?.value,
    };
    done(null, result);
  }
}
