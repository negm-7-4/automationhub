import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Workflow as WorkflowIcon, Zap } from 'lucide-react';
import { WORKFLOW_TYPES, type CreateWorkflowInput } from '@automationhub/shared';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { WorkflowStatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { ApiError } from '@/lib/api';
import { useWorkflows, useCreateWorkflow } from '@/hooks/use-workflows';
import { useProjects, useCreateProject } from '@/hooks/use-settings';

export function WorkflowsPage() {
  const workflows = useWorkflows();
  const [open, setOpen] = useState(false);

  return (
    <div>
      <PageHeader
        title="Workflows"
        description="Build and run automations synced to your n8n engine."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            New workflow
          </Button>
        }
      />

      {workflows.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : workflows.data && workflows.data.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workflows.data.map((wf, i) => (
            <motion.div
              key={wf.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <Link to={`/workflows/${wf.id}`}>
                <Card className="group h-full p-5 transition-colors hover:border-primary/50">
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <WorkflowIcon className="h-4 w-4" />
                    </span>
                    <WorkflowStatusBadge status={wf.status} />
                  </div>
                  <h3 className="mt-3 truncate font-medium group-hover:text-primary">{wf.name}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {wf.description || 'No description'}
                  </p>
                  <p className="mt-3 text-xs text-muted-foreground">
                    v{wf.version} ·{' '}
                    {wf.lastExecutionAt
                      ? `ran ${new Date(wf.lastExecutionAt).toLocaleDateString()}`
                      : 'never run'}
                  </p>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Zap}
          title="No workflows yet"
          description="Create your first automation from a template or a blank canvas."
          action={
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              New workflow
            </Button>
          }
        />
      )}

      <CreateWorkflowDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

function CreateWorkflowDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [name, setName] = useState('');
  const [templateId, setTemplateId] = useState<string | undefined>();
  const projects = useProjects();
  const createProject = useCreateProject();
  const createWorkflow = useCreateWorkflow();

  const submit = async () => {
    if (!name.trim()) {
      toast.error('Give your workflow a name');
      return;
    }
    try {
      let projectId = projects.data?.[0]?.id;
      if (!projectId) {
        const project = await createProject.mutateAsync({ name: 'My Automations' });
        projectId = project.id;
      }
      const input: CreateWorkflowInput = { name: name.trim(), projectId, templateId };
      await createWorkflow.mutateAsync(input);
      toast.success('Workflow created');
      setName('');
      setTemplateId(undefined);
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create workflow');
    }
  };

  const pending = createWorkflow.isPending || createProject.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New workflow</DialogTitle>
          <DialogDescription>Start from a template or a blank canvas.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="wf-name">Name</Label>
            <Input
              id="wf-name"
              placeholder="e.g. Lead follow-up"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Template</Label>
            <div className="grid max-h-56 grid-cols-2 gap-2 overflow-y-auto pr-1">
              <TemplateOption
                active={!templateId}
                title="Blank"
                description="Empty canvas"
                onClick={() => setTemplateId(undefined)}
              />
              {WORKFLOW_TYPES.slice(0, 9).map((t) => (
                <TemplateOption
                  key={t.id}
                  active={templateId === t.id}
                  title={t.name}
                  description={t.description}
                  onClick={() => setTemplateId(t.id)}
                />
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={pending}>
            {pending && <Spinner />}
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TemplateOption({
  active,
  title,
  description,
  onClick,
}: {
  active: boolean;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border p-3 text-left transition-colors ${
        active ? 'border-primary bg-primary/5' : 'hover:border-primary/40'
      }`}
    >
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{description}</p>
    </button>
  );
}
