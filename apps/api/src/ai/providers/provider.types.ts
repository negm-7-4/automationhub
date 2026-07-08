export interface AiCompletion {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

export interface AiCompletionProvider {
  readonly name: string;
  readonly model: string;
  complete(system: string, user: string): Promise<AiCompletion>;
}

/** Shared fetch with timeout for all providers. */
export async function fetchJson<T>(url: string, init: RequestInit, timeoutMs = 60_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`${response.status} ${body.slice(0, 300)}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}
