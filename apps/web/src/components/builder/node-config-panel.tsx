import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { WorkflowNode } from '@automationhub/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { catalogByNodeType } from '@/lib/builder/node-catalog';

interface NodeConfigPanelProps {
  node: WorkflowNode;
  onChange: (patch: Partial<WorkflowNode>) => void;
  onDelete: () => void;
  onClose: () => void;
}

export function NodeConfigPanel({ node, onChange, onDelete, onClose }: NodeConfigPanelProps) {
  const meta = catalogByNodeType(node.type);
  const [name, setName] = useState(node.name);
  const [params, setParams] = useState(() => JSON.stringify(node.parameters ?? {}, null, 2));
  const [paramError, setParamError] = useState<string | null>(null);

  useEffect(() => {
    setName(node.name);
    setParams(JSON.stringify(node.parameters ?? {}, null, 2));
    setParamError(null);
  }, [node.id, node.name, node.parameters]);

  const commitName = () => {
    const trimmed = name.trim();
    if (trimmed && trimmed !== node.name) onChange({ name: trimmed });
  };

  const commitParams = () => {
    try {
      const parsed = JSON.parse(params || '{}') as Record<string, unknown>;
      setParamError(null);
      onChange({ parameters: parsed });
    } catch {
      setParamError('Invalid JSON');
    }
  };

  return (
    <div className="flex h-full w-72 flex-col border-l bg-card">
      <div className="flex items-center justify-between border-b p-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{meta?.name ?? node.type}</p>
          <p className="truncate font-mono text-[11px] text-muted-foreground">{node.type}</p>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close panel">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-3">
        <div className="space-y-1.5">
          <Label htmlFor="node-name">Name</Label>
          <Input
            id="node-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => e.key === 'Enter' && commitName()}
          />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="node-disabled">Disabled</Label>
          <Switch
            id="node-disabled"
            checked={Boolean(node.disabled)}
            onCheckedChange={(v) => onChange({ disabled: v })}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="node-params">Parameters (JSON)</Label>
          <textarea
            id="node-params"
            value={params}
            onChange={(e) => setParams(e.target.value)}
            onBlur={commitParams}
            spellCheck={false}
            className="h-40 w-full resize-none rounded-md border bg-background p-2 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {paramError && <p className="text-xs text-destructive">{paramError}</p>}
          {meta?.requiresAuth && (
            <p className="text-[11px] text-muted-foreground">
              This node needs a connection. Configure credentials in Settings → Connections.
            </p>
          )}
        </div>
      </div>

      <div className="border-t p-3">
        <Button variant="destructive" size="sm" className="w-full" onClick={onDelete}>
          <Trash2 className="h-4 w-4" /> Delete node
        </Button>
      </div>
    </div>
  );
}
