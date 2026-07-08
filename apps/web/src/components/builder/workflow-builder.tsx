import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  addEdge,
  Background,
  Controls,
  type Connection,
  type Edge,
  MarkerType,
  MiniMap,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type NodeMouseHandler,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { WorkflowGraph, WorkflowNode } from '@automationhub/shared';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/sonner';
import { ApiError } from '@/lib/api';
import { useWorkflowGraph, useSaveWorkflowGraph } from '@/hooks/use-workflow-graph';
import { useWorkflow } from '@/hooks/use-workflows';
import {
  type BuilderNode,
  flowToWorkflowGraph,
  uniqueNodeName,
  workflowGraphToFlow,
} from '@/lib/builder/graph-adapter';
import { autoLayout } from '@/lib/builder/auto-layout';
import { catalogByKey, type CatalogNode } from '@/lib/builder/node-catalog';
import { ConnectorNode } from './connector-node';
import { NodePalette } from './node-palette';
import { NodeConfigPanel } from './node-config-panel';
import { BuilderToolbar } from './builder-toolbar';
import { AiGenerateDialog } from './ai-generate-dialog';

const nodeTypes = { connector: ConnectorNode };
const HISTORY_LIMIT = 50;
let nodeSeq = 0;

interface Snapshot {
  nodes: BuilderNode[];
  edges: Edge[];
}

function BuilderInner({ workflowId }: { workflowId: string }) {
  const graphQuery = useWorkflowGraph(workflowId);
  const workflow = useWorkflow(workflowId);
  const save = useSaveWorkflowGraph(workflowId);
  const { screenToFlowPosition, fitView } = useReactFlow();

  const [nodes, setNodes, onNodesChange] = useNodesState<BuilderNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  const past = useRef<Snapshot[]>([]);
  const future = useRef<Snapshot[]>([]);
  const [histTick, setHistTick] = useState(0);

  // Hydrate the canvas once the graph loads.
  const loaded = useRef(false);
  useEffect(() => {
    if (loaded.current || !graphQuery.data) return;
    const { nodes: n, edges: e } = workflowGraphToFlow(graphQuery.data);
    setNodes(n);
    setEdges(e);
    loaded.current = true;
  }, [graphQuery.data, setNodes, setEdges]);

  const snapshot = useCallback((): Snapshot => ({ nodes, edges }), [nodes, edges]);

  const pushHistory = useCallback(() => {
    past.current.push(snapshot());
    if (past.current.length > HISTORY_LIMIT) past.current.shift();
    future.current = [];
    setDirty(true);
    setHistTick((t) => t + 1);
  }, [snapshot]);

  const applySnapshot = useCallback(
    (snap: Snapshot) => {
      setNodes(snap.nodes);
      setEdges(snap.edges);
      setDirty(true);
      setHistTick((t) => t + 1);
    },
    [setNodes, setEdges],
  );

  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(snapshot());
    applySnapshot(prev);
  }, [snapshot, applySnapshot]);

  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(snapshot());
    applySnapshot(next);
  }, [snapshot, applySnapshot]);

  const onConnect = useCallback(
    (connection: Connection) => {
      pushHistory();
      setEdges((eds) =>
        addEdge(
          { ...connection, animated: true, markerEnd: { type: MarkerType.ArrowClosed } },
          eds,
        ),
      );
    },
    [pushHistory, setEdges],
  );

  const addNode = useCallback(
    (catalog: CatalogNode, position: { x: number; y: number }) => {
      pushHistory();
      setNodes((current) => {
        const workflowNodes = current.map((n) => n.data.workflow);
        const wf: WorkflowNode = {
          id: `node-${Date.now()}-${(nodeSeq += 1)}`,
          name: uniqueNodeName(catalog.name, workflowNodes),
          type: catalog.n8nNodeType,
          typeVersion: 1,
          position: [Math.round(position.x), Math.round(position.y)],
          parameters: {},
        };
        return [...current, { id: wf.id, type: 'connector', position, data: { workflow: wf } }];
      });
    },
    [pushHistory, setNodes],
  );

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const key = event.dataTransfer.getData('application/automationhub-node');
      const catalog = key ? catalogByKey(key) : undefined;
      if (!catalog) return;
      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      addNode(catalog, position);
    },
    [addNode, screenToFlowPosition],
  );

  const updateSelectedNode = useCallback(
    (patch: Partial<WorkflowNode>) => {
      if (!selectedId) return;
      pushHistory();
      setNodes((current) =>
        current.map((n) =>
          n.id === selectedId ? { ...n, data: { workflow: { ...n.data.workflow, ...patch } } } : n,
        ),
      );
    },
    [selectedId, pushHistory, setNodes],
  );

  const deleteNode = useCallback(
    (id: string) => {
      pushHistory();
      setNodes((current) => current.filter((n) => n.id !== id));
      setEdges((current) => current.filter((e) => e.source !== id && e.target !== id));
      setSelectedId((sel) => (sel === id ? null : sel));
    },
    [pushHistory, setNodes, setEdges],
  );

  const runAutoLayout = useCallback(() => {
    pushHistory();
    setNodes((current) => autoLayout(current, edges));
    window.requestAnimationFrame(() => fitView({ duration: 300, padding: 0.2 }));
  }, [pushHistory, setNodes, edges, fitView]);

  const applyGeneratedGraph = useCallback(
    (graph: WorkflowGraph) => {
      pushHistory();
      const { nodes: n, edges: e } = workflowGraphToFlow(graph);
      const laidOut = autoLayout(n, e);
      setNodes(laidOut);
      setEdges(e);
      window.requestAnimationFrame(() => fitView({ duration: 300, padding: 0.2 }));
    },
    [pushHistory, setNodes, setEdges, fitView],
  );

  const handleSave = useCallback(async () => {
    const graph = flowToWorkflowGraph(nodes, edges, graphQuery.data?.settings);
    try {
      await save.mutateAsync({ graph, expectedVersion: workflow.data?.version ?? 1 });
      setDirty(false);
      toast.success('Workflow saved');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Save failed');
    }
  }, [nodes, edges, graphQuery.data?.settings, save, workflow.data?.version]);

  const onNodeClick: NodeMouseHandler = useCallback((_e, node) => setSelectedId(node.id), []);

  // Keyboard shortcuts (guarded against typing in inputs).
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = ['INPUT', 'TEXTAREA'].includes(target.tagName) || target.isContentEditable;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSave();
      } else if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (
        mod &&
        (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))
      ) {
        e.preventDefault();
        redo();
      } else if ((e.key === 'Backspace' || e.key === 'Delete') && selectedId && !typing) {
        e.preventDefault();
        deleteNode(selectedId);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleSave, undo, redo, deleteNode, selectedId]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedId)?.data.workflow ?? null,
    [nodes, selectedId],
  );

  void histTick; // re-render trigger for undo/redo availability

  if (graphQuery.isLoading) {
    return <Skeleton className="h-[600px] w-full rounded-xl" />;
  }

  return (
    <div className="flex h-[calc(100vh-16rem)] min-h-[520px] overflow-hidden rounded-xl border">
      <NodePalette
        onAdd={(catalog) =>
          addNode(catalog, { x: 120 + nodes.length * 40, y: 120 + nodes.length * 20 })
        }
      />

      <div className="relative flex-1" onDrop={onDrop} onDragOver={(e) => e.preventDefault()}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={onNodeClick}
          onPaneClick={() => setSelectedId(null)}
          defaultEdgeOptions={{ animated: true, markerEnd: { type: MarkerType.ArrowClosed } }}
          deleteKeyCode={null}
          fitView
          proOptions={{ hideAttribution: true }}
        >
          <Background gap={16} />
          <Controls showInteractive={false} />
          <MiniMap pannable zoomable className="!bg-card" />
          <Panel position="top-center">
            <BuilderToolbar
              dirty={dirty}
              saving={save.isPending}
              version={workflow.data?.version ?? 1}
              canUndo={past.current.length > 0}
              canRedo={future.current.length > 0}
              onSave={handleSave}
              onUndo={undo}
              onRedo={redo}
              onAutoLayout={runAutoLayout}
              onFit={() => fitView({ duration: 300, padding: 0.2 })}
              onOpenAi={() => setAiOpen(true)}
            />
          </Panel>
          {nodes.length === 0 && (
            <Panel position="top-left">
              <div className="pointer-events-none mt-16 max-w-xs rounded-lg border border-dashed bg-card/60 p-4 text-sm text-muted-foreground">
                Drag nodes from the left, or hit{' '}
                <span className="font-medium text-foreground">AI</span> to generate a workflow from
                a prompt.
              </div>
            </Panel>
          )}
        </ReactFlow>
      </div>

      {selectedNode && (
        <NodeConfigPanel
          node={selectedNode}
          onChange={updateSelectedNode}
          onDelete={() => deleteNode(selectedNode.id)}
          onClose={() => setSelectedId(null)}
        />
      )}

      <AiGenerateDialog open={aiOpen} onOpenChange={setAiOpen} onApply={applyGeneratedGraph} />
    </div>
  );
}

export function WorkflowBuilder({ workflowId }: { workflowId: string }) {
  return (
    <ReactFlowProvider>
      <BuilderInner workflowId={workflowId} />
    </ReactFlowProvider>
  );
}
