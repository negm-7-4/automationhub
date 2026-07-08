import dagre from '@dagrejs/dagre';
import type { Edge } from '@xyflow/react';
import type { BuilderNode } from './graph-adapter';

const NODE_W = 220;
const NODE_H = 90;

/** Left-to-right dagre layout; returns nodes with computed positions. */
export function autoLayout(nodes: BuilderNode[], edges: Edge[]): BuilderNode[] {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'LR', nodesep: 48, ranksep: 96 });
  g.setDefaultEdgeLabel(() => ({}));

  for (const node of nodes) {
    g.setNode(node.id, { width: NODE_W, height: NODE_H });
  }
  for (const edge of edges) {
    g.setEdge(edge.source, edge.target);
  }
  dagre.layout(g);

  return nodes.map((node) => {
    const pos = g.node(node.id);
    return {
      ...node,
      position: { x: Math.round(pos.x - NODE_W / 2), y: Math.round(pos.y - NODE_H / 2) },
    };
  });
}
