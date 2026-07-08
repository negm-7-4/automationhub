import { LayoutGrid, Maximize, Redo2, Save, Sparkles, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

interface BuilderToolbarProps {
  dirty: boolean;
  saving: boolean;
  version: number;
  canUndo: boolean;
  canRedo: boolean;
  onSave: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onAutoLayout: () => void;
  onFit: () => void;
  onOpenAi: () => void;
}

export function BuilderToolbar({
  dirty,
  saving,
  version,
  canUndo,
  canRedo,
  onSave,
  onUndo,
  onRedo,
  onAutoLayout,
  onFit,
  onOpenAi,
}: BuilderToolbarProps) {
  return (
    <div className="flex items-center gap-1 rounded-lg border bg-card/90 p-1 shadow-sm backdrop-blur">
      <Button
        variant="ghost"
        size="icon"
        onClick={onUndo}
        disabled={!canUndo}
        aria-label="Undo"
        title="Undo (Ctrl+Z)"
      >
        <Undo2 className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={onRedo}
        disabled={!canRedo}
        aria-label="Redo"
        title="Redo (Ctrl+Shift+Z)"
      >
        <Redo2 className="h-4 w-4" />
      </Button>
      <span className="mx-1 h-5 w-px bg-border" />
      <Button
        variant="ghost"
        size="icon"
        onClick={onAutoLayout}
        aria-label="Auto layout"
        title="Auto layout"
      >
        <LayoutGrid className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" onClick={onFit} aria-label="Fit view" title="Fit view">
        <Maximize className="h-4 w-4" />
      </Button>
      <span className="mx-1 h-5 w-px bg-border" />
      <Button variant="ghost" size="sm" onClick={onOpenAi} title="Generate with AI">
        <Sparkles className="h-4 w-4" /> AI
      </Button>
      <span className="mx-1 h-5 w-px bg-border" />
      <span className="px-2 text-xs text-muted-foreground tabular-nums">v{version}</span>
      <Button size="sm" onClick={onSave} disabled={!dirty || saving} title="Save (Ctrl+S)">
        {saving ? <Spinner /> : <Save className="h-4 w-4" />}
        {dirty ? 'Save' : 'Saved'}
      </Button>
    </div>
  );
}
