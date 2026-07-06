import { ExecutionStatus } from '@automationhub/shared';
import { N8nClient } from './n8n.client';
import { AppConfig } from '../config/app.config';
import type { N8nExecution } from './n8n.types';

function makeConfig(overrides: Record<string, unknown> = {}): AppConfig {
  const values: Record<string, unknown> = {
    N8N_BASE_URL: 'http://n8n.test',
    N8N_API_KEY: 'key-123',
    ...overrides,
  };
  return {
    get: (k: string) => values[k],
    get n8nConfigured() {
      return Boolean(values.N8N_API_KEY);
    },
  } as unknown as AppConfig;
}

describe('N8nClient', () => {
  afterEach(() => jest.restoreAllMocks());

  it('reports configuration state', () => {
    expect(new N8nClient(makeConfig()).isConfigured()).toBe(true);
    expect(new N8nClient(makeConfig({ N8N_API_KEY: '' })).isConfigured()).toBe(false);
  });

  it('creates a workflow against the real API contract', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ id: 'n8n-1', name: 'Wf', active: false, nodes: [], connections: {} }),
        {
          status: 200,
        },
      ),
    );
    const client = new N8nClient(makeConfig());
    const wf = await client.createWorkflow('Wf', { nodes: [], connections: {} });

    expect(wf.id).toBe('n8n-1');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://n8n.test/api/v1/workflows');
    expect(init?.method).toBe('POST');
    expect((init?.headers as Record<string, string>)['X-N8N-API-KEY']).toBe('key-123');
  });

  it('retries once on network failure then succeeds', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockRejectedValueOnce(new Error('ECONNREFUSED'))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [] }), { status: 200 }));
    const client = new N8nClient(makeConfig());
    const list = await client.listExecutions('n8n-1');
    expect(list).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('throws when unconfigured', async () => {
    const client = new N8nClient(makeConfig({ N8N_API_KEY: '' }));
    await expect(client.deleteWorkflow('x')).rejects.toThrow(/not configured/);
  });

  it('maps execution statuses', () => {
    expect(N8nClient.mapStatus({ status: 'success' } as N8nExecution)).toBe(
      ExecutionStatus.SUCCESS,
    );
    expect(N8nClient.mapStatus({ status: 'error' } as N8nExecution)).toBe(ExecutionStatus.FAILED);
    expect(N8nClient.mapStatus({ finished: false } as N8nExecution)).toBe(ExecutionStatus.RUNNING);
  });
});
