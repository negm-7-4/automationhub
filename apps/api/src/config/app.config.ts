import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './env.validation';

/**
 * Typed, injectable accessor over the validated environment. Exposes feature
 * flags so optional integrations (OAuth, n8n) disable cleanly when unconfigured
 * instead of crashing the app.
 */
@Injectable()
export class AppConfig {
  constructor(private readonly config: ConfigService<Env, true>) {}

  get<K extends keyof Env>(key: K): Env[K] {
    return this.config.get(key, { infer: true });
  }

  get isProduction(): boolean {
    return this.get('NODE_ENV') === 'production';
  }

  get isTest(): boolean {
    return this.get('NODE_ENV') === 'test';
  }

  get googleOAuthEnabled(): boolean {
    return Boolean(this.get('GOOGLE_CLIENT_ID') && this.get('GOOGLE_CLIENT_SECRET'));
  }

  get githubOAuthEnabled(): boolean {
    return Boolean(this.get('GITHUB_CLIENT_ID') && this.get('GITHUB_CLIENT_SECRET'));
  }

  /** n8n orchestration requires an API key; without it, sync is a no-op. */
  get n8nConfigured(): boolean {
    return Boolean(this.get('N8N_API_KEY'));
  }

  get stripeEnabled(): boolean {
    return Boolean(this.get('STRIPE_SECRET_KEY'));
  }

  get aiEnabled(): boolean {
    return Boolean(
      this.get('ANTHROPIC_API_KEY') || this.get('OPENAI_API_KEY') || this.get('GEMINI_API_KEY'),
    );
  }
}
