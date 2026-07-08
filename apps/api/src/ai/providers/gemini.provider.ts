import { type AiCompletion, type AiCompletionProvider, fetchJson } from './provider.types';

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
}

export class GeminiProvider implements AiCompletionProvider {
  readonly name = 'gemini';
  readonly model = 'gemini-2.0-flash';

  constructor(private readonly apiKey: string) {}

  async complete(system: string, user: string): Promise<AiCompletion> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;
    const body = await fetchJson<GeminiResponse>(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0.2 },
      }),
    });
    return {
      text: body.candidates?.[0]?.content?.parts?.[0]?.text ?? '',
      inputTokens: body.usageMetadata?.promptTokenCount ?? 0,
      outputTokens: body.usageMetadata?.candidatesTokenCount ?? 0,
    };
  }
}
