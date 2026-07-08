import { type AiCompletion, type AiCompletionProvider, fetchJson } from './provider.types';

interface AnthropicResponse {
  content: { type: string; text?: string }[];
  usage?: { input_tokens: number; output_tokens: number };
}

export class AnthropicProvider implements AiCompletionProvider {
  readonly name = 'anthropic';
  readonly model = 'claude-sonnet-4-5';

  constructor(private readonly apiKey: string) {}

  async complete(system: string, user: string): Promise<AiCompletion> {
    const body = await fetchJson<AnthropicResponse>('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 4096,
        system,
        messages: [{ role: 'user', content: user }],
      }),
    });
    const text = body.content.find((b) => b.type === 'text')?.text ?? '';
    return {
      text,
      inputTokens: body.usage?.input_tokens ?? 0,
      outputTokens: body.usage?.output_tokens ?? 0,
    };
  }
}
