import { useMemo, useState } from 'react';
import { Search, Zap } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { CATALOG, CATALOG_CATEGORIES, type CatalogNode } from '@/lib/builder/node-catalog';

interface NodePaletteProps {
  onAdd: (node: CatalogNode) => void;
}

export function NodePalette({ onAdd }: NodePaletteProps) {
  const [search, setSearch] = useState('');

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matches = CATALOG.filter((c) => !q || c.name.toLowerCase().includes(q));
    return CATALOG_CATEGORIES.map((category) => ({
      category,
      items: matches.filter((c) => c.category === category),
    })).filter((g) => g.items.length > 0);
  }, [search]);

  return (
    <div className="flex h-full w-60 flex-col border-r bg-card/50">
      <div className="border-b p-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search nodes…"
            className="pl-8"
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {grouped.map((group) => (
          <div key={group.category} className="mb-3">
            <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {group.category}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/automationhub-node', item.key);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onClick={() => onAdd(item)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm',
                    'hover:bg-accent hover:text-accent-foreground',
                  )}
                >
                  <Zap className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="truncate">{item.name}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="border-t p-2 text-center text-[11px] text-muted-foreground">
        Drag onto the canvas or click to add
      </p>
    </div>
  );
}
