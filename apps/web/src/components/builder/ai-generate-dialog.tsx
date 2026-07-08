import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { WorkflowGraph } from '@automationhub/shared';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/sonner';
import { ApiError } from '@/lib/api';
import { useGenerateWorkflow } from '@/hooks/use-ai';

const EXAMPLES = [
  'When a GitHub CI build fails, post the details to Slack',
  'Every morning, summarize new Notion pages with AI and email me',
  'On a new Stripe payment, create an invoice and send a thank-you email',
];

interface AiGenerateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApply: (graph: WorkflowGraph) => void;
}

export function AiGenerateDialog({ open, onOpenChange, onApply }: AiGenerateDialogProps) {
  const [prompt, setPrompt] = useState('');
  const generate = useGenerateWorkflow();

  const handleGenerate = async () => {
    if (prompt.trim().length < 4) return;
    try {
      const result = await generate.mutateAsync(prompt.trim());
      onApply(result.graph);
      toast.success(`Generated ${result.graph.nodes.length} nodes`, {
        description: result.summary,
      });
      onOpenChange(false);
      setPrompt('');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Generation failed');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" /> Generate with AI
          </DialogTitle>
          <DialogDescription>
            Describe the automation in plain language. Works even without an AI key — it falls back
            to the closest curated template.
          </DialogDescription>
        </DialogHeader>

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. When a form is submitted, add the lead to HubSpot and notify #sales on Slack"
          className="h-28 w-full resize-none rounded-md border bg-background p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />

        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setPrompt(ex)}
              className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground hover:bg-accent"
            >
              {ex.length > 42 ? `${ex.slice(0, 42)}…` : ex}
            </button>
          ))}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleGenerate}
            disabled={generate.isPending || prompt.trim().length < 4}
          >
            {generate.isPending ? <Spinner /> : <Sparkles className="h-4 w-4" />}
            Generate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
