import type { Edge, Node } from '@xyflow/react';
import type { WorkflowGraph, WorkflowNode } from '@automationhub/shared';

// ---------------------------------------------------------------------------
// Lossless conversion between the React Flow model (nodes/edges, {x,y} points,
// edges by node id) and the n8n WorkflowGraph (position tuples, connections
// keyed by node NAME). This adapter is the critical round-trip contract.
// ---------------------------------------------------------------------------

export interface BuilderNodeData extends Record<string, unknown> {
  workflow: WorkflowNode;
}

export type BuilderNode = Node<BuilderNodeData>;

export function workflowGraphToFlow(graph: WorkflowGraph): { nodes: BuilderNode[]; edges: Edge[] } {
  const nodes: BuilderNode[] = graph.nodes.map((n) => ({
    id: n.id,
    type: 'connector',
    position: { x: n.position[0], y: n.position[1] },
    data: { workflow: n },
  }));

  const nameToId = new Map(graph.nodes.map((n) => [n.name, n.id]));
  const edges: Edge[] = [];
  for (const [sourceName, outputs] of Object.entries(graph.connections ?? {})) {
    const sourceId = nameToId.get(sourceName);
    if (!sourceId) continue;
    const mains = outputs.main ?? [];
    mains.forEach((targets, outputIndex) => {
      targets.forEach((target) => {
        const targetId = nameToId.get(target.node);
        if (!targetId) return;
        edges.push({
          id: `${sourceId}:${outputIndex}->${targetId}:${target.index}`,
          source: sourceId,
          target: targetId,
          animated: true,
        });
      });
    });
  }
  return { nodes, edges };
}

export function flowToWorkflowGraph(
  nodes: BuilderNode[],
  edges: Edge[],
  settings?: Record<string, unknown>,
): WorkflowGraph {
  const idToName = new Map(nodes.map((n) => [n.id, n.data.workflow.name]));

  const workflowNodes: WorkflowNode[] = nodes.map((n) => ({
    ...n.data.workflow,
    position: [Math.round(n.position.x), Math.round(n.position.y)],
  }));

  const connections: WorkflowGraph['connections'] = {};
  for (const edge of edges) {
    const sourceName = idToName.get(edge.source);
    const targetName = idToName.get(edge.target);
    if (!sourceName || !targetName) continue;
    connections[sourceName] ??= { main: [[]] };
    const main = connections[sourceName].main;
    main[0] ??= [];
    main[0].push({ node: targetName, type: 'main', index: 0 });
  }

  return { nodes: workflowNodes, connections, settings: settings ?? { executionOrder: 'v1' } };
}

/** Ensure a proposed node name is unique within the current node set. */
export function uniqueNodeName(base: string, existing: WorkflowNode[]): string {
  const taken = new Set(existing.map((n) => n.name));
  if (!taken.has(base)) return base;
  let i = 2;
  while (taken.has(`${base} ${i}`)) i += 1;
  return `${base} ${i}`;
}
