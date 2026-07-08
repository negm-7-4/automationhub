import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { catalogByNodeType } from '@/lib/builder/node-catalog';
import type { BuilderNode } from '@/lib/builder/graph-adapter';

const CATEGORY_COLOR: Record<string, string> = {
  trigger: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  ai: 'bg-violet-500/15 text-violet-600 dark:text-violet-400',
  communication: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  productivity: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  developer: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
  commerce: 'bg-green-500/15 text-green-600 dark:text-green-400',
  database: 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
  storage: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  marketing: 'bg-pink-500/15 text-pink-600 dark:text-pink-400',
  core: 'bg-muted text-muted-foreground',
};

function ConnectorNodeComponent({ data, selected }: NodeProps<BuilderNode>) {
  const wf = data.workflow;
  const meta = catalogByNodeType(wf.type);
  const category = meta?.category ?? 'core';
  const isTrigger = category === 'trigger';

  return (
    <div
      className={cn(
        'w-[200px] rounded-xl border bg-card px-3 py-2.5 shadow-sm transition-all',
        selected ? 'border-primary ring-2 ring-primary/30' : 'border-border',
        wf.disabled && 'opacity-50',
      )}
    >
      {!isTrigger && (
        <Handle
          type="target"
          position={Position.Left}
          className="!h-2.5 !w-2.5 !bg-muted-foreground"
        />
      )}
      <div className="flex items-center gap-2">
        <span
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-lg',
            CATEGORY_COLOR[category],
          )}
        >
          <Zap className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium leading-tight">{wf.name}</p>
          <p className="truncate text-[11px] text-muted-foreground">{meta?.name ?? wf.type}</p>
        </div>
      </div>
      <Handle type="source" position={Position.Right} className="!h-2.5 !w-2.5 !bg-primary" />
    </div>
  );
}

export const ConnectorNode = memo(ConnectorNodeComponent);
