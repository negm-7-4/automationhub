import {
  CONNECTORS,
  getConnector,
  type WorkflowGraph,
  type WorkflowNode,
  WORKFLOW_TYPES,
} from '@automationhub/shared';

const EMPTY_GRAPH: WorkflowGraph = {
  nodes: [],
  connections: {},
  settings: { executionOrder: 'v1' },
};

/**
 * Build a real, n8n-importable starter graph for a curated workflow template:
 * a manual trigger wired linearly into one node per connector in the template.
 */
export function buildTemplateGraph(templateId: string): WorkflowGraph {
  const template = WORKFLOW_TYPES.find((t) => t.id === templateId);
  if (!template) return structuredClone(EMPTY_GRAPH);

  const nodes: WorkflowNode[] = [
    {
      id: 'trigger',
      name: 'Manual Trigger',
      type: 'n8n-nodes-base.manualTrigger',
      typeVersion: 1,
      position: [240, 300],
      parameters: {},
    },
  ];

  const connections: WorkflowGraph['connections'] = {};
  let previousName = 'Manual Trigger';
  let x = 480;

  template.connectors.forEach((connectorId, index) => {
    const connector = getConnector(connectorId) ?? CONNECTORS[0];
    const nodeName = `${connector.name}`;
    nodes.push({
      id: `node-${index}`,
      name: nodeName,
      type: connector.n8nNodeType,
      typeVersion: 1,
      position: [x, 300],
      parameters: {},
    });
    connections[previousName] = {
      main: [[{ node: nodeName, type: 'main', index: 0 }]],
    };
    previousName = nodeName;
    x += 240;
  });

  return { nodes, connections, settings: { executionOrder: 'v1' } };
}
