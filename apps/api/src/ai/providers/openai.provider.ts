import { type AiCompletion, type AiCompletionProvider, fetchJson } from './provider.types';

interface OpenAiResponse {
  choices: { message: { content: string } }[];
  usage?: { prompt_tokens: number; completion_tokens: number };
}

export class OpenAiProvider implements AiCompletionProvider {
  readonly name = 'openai';
  readonly model = 'gpt-4o-mini';

  constructor(private readonly apiKey: string) {}

  async complete(system: string, user: string): Promise<AiCompletion> {
    const body = await fetchJson<OpenAiResponse>('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });
    return {
      text: body.choices[0]?.message?.content ?? '',
      inputTokens: body.usage?.prompt_tokens ?? 0,
      outputTokens: body.usage?.completion_tokens ?? 0,
    };
  }
}
