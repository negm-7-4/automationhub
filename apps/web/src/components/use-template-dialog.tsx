import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Rocket } from 'lucide-react';
import type { MarketplaceItemDto } from '@automationhub/shared';
import { getConnector } from '@automationhub/shared';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/sonner';
import { ApiError } from '@/lib/api';
import { useProjects } from '@/hooks/use-settings';
import { useUseTemplate } from '@/hooks/use-marketplace';

interface UseTemplateDialogProps {
  item: MarketplaceItemDto | null;
  onOpenChange: (open: boolean) => void;
}

export function UseTemplateDialog({ item, onOpenChange }: UseTemplateDialogProps) {
  const navigate = useNavigate();
  const projects = useProjects();
  const useTemplate = useUseTemplate();
  const [projectId, setProjectId] = useState('');
  const [name, setName] = useState('');

  const effectiveProject = projectId || projects.data?.[0]?.id || '';

  const handleUse = async () => {
    if (!item || !effectiveProject) return;
    try {
      const workflow = await useTemplate.mutateAsync({
        itemId: item.id,
        input: { projectId: effectiveProject, name: name.trim() || undefined },
      });
      toast.success('Workflow created from template');
      onOpenChange(false);
      navigate(`/workflows/${workflow.id}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to use template');
    }
  };

  return (
    <Dialog open={Boolean(item)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{item?.name}</DialogTitle>
          <DialogDescription>{item?.description}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-1.5">
          {item?.connectors.map((c) => (
            <Badge key={c} variant="secondary">
              {getConnector(c)?.name ?? c}
            </Badge>
          ))}
          <Badge variant="outline">{item?.nodeCount} nodes</Badge>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="tpl-project">Project</Label>
            <select
              id="tpl-project"
              value={effectiveProject}
              onChange={(e) => setProjectId(e.target.value)}
              className="h-9 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {projects.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tpl-name">Workflow name (optional)</Label>
            <Input
              id="tpl-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={item?.name}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleUse} disabled={useTemplate.isPending || !effectiveProject}>
            {useTemplate.isPending ? <Spinner /> : <Rocket className="h-4 w-4" />}
            Use template
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
