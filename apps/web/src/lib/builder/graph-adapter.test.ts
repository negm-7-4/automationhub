import { describe, expect, it } from 'vitest';
import { workflowGraphSchema, type WorkflowGraph } from '@automationhub/shared';
import { flowToWorkflowGraph, uniqueNodeName, workflowGraphToFlow } from './graph-adapter';

function roundTrip(graph: WorkflowGraph): WorkflowGraph {
  const { nodes, edges } = workflowGraphToFlow(graph);
  return flowToWorkflowGraph(nodes, edges, graph.settings);
}

const trigger = {
  id: 'trigger',
  name: 'Manual Trigger',
  type: 'n8n-nodes-base.manualTrigger',
  typeVersion: 1,
  position: [240, 300] as [number, number],
  parameters: {},
};

describe('graph-adapter', () => {
  it('round-trips an empty graph', () => {
    const graph: WorkflowGraph = { nodes: [], connections: {}, settings: { executionOrder: 'v1' } };
    expect(roundTrip(graph)).toEqual(graph);
  });

  it('round-trips a single-node graph', () => {
    const graph: WorkflowGraph = {
      nodes: [trigger],
      connections: {},
      settings: { executionOrder: 'v1' },
    };
    expect(roundTrip(graph)).toEqual(graph);
  });

  it('round-trips a linear multi-node graph keyed by node name', () => {
    const graph: WorkflowGraph = {
      nodes: [
        trigger,
        {
          id: 'a',
          name: 'OpenAI',
          type: '@n8n/n8n-nodes-langchain.openAi',
          typeVersion: 1,
          position: [480, 300],
          parameters: {},
        },
        {
          id: 'b',
          name: 'Slack',
          type: 'n8n-nodes-base.slack',
          typeVersion: 1,
          position: [720, 300],
          parameters: {},
        },
      ],
      connections: {
        'Manual Trigger': { main: [[{ node: 'OpenAI', type: 'main', index: 0 }]] },
        OpenAI: { main: [[{ node: 'Slack', type: 'main', index: 0 }]] },
      },
      settings: { executionOrder: 'v1' },
    };
    const result = roundTrip(graph);
    expect(workflowGraphSchema.safeParse(result).success).toBe(true);
    expect(Object.keys(result.connections)).toEqual(
      expect.arrayContaining(['Manual Trigger', 'OpenAI']),
    );
    expect(result.connections['Manual Trigger'].main[0][0].node).toBe('OpenAI');
  });

  it('round-trips a fan-out (one source to two targets)', () => {
    const graph: WorkflowGraph = {
      nodes: [
        trigger,
        {
          id: 'l',
          name: 'Slack',
          type: 'n8n-nodes-base.slack',
          typeVersion: 1,
          position: [480, 200],
          parameters: {},
        },
        {
          id: 'r',
          name: 'Gmail',
          type: 'n8n-nodes-base.gmail',
          typeVersion: 1,
          position: [480, 400],
          parameters: {},
        },
      ],
      connections: {
        'Manual Trigger': {
          main: [
            [
              { node: 'Slack', type: 'main', index: 0 },
              { node: 'Gmail', type: 'main', index: 0 },
            ],
          ],
        },
      },
      settings: { executionOrder: 'v1' },
    };
    const result = roundTrip(graph);
    expect(result.connections['Manual Trigger'].main[0]).toHaveLength(2);
    expect(workflowGraphSchema.safeParse(result).success).toBe(true);
  });

  it('generates unique node names', () => {
    const existing = [trigger, { ...trigger, id: 'x', name: 'Slack' }];
    expect(uniqueNodeName('Slack', existing)).toBe('Slack 2');
    expect(uniqueNodeName('Gmail', existing)).toBe('Gmail');
  });
});
