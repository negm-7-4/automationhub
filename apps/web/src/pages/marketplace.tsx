import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Store, Users } from 'lucide-react';
import type { MarketplaceItemDto } from '@automationhub/shared';
import { CONNECTOR_CATEGORIES, getConnector } from '@automationhub/shared';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { UseTemplateDialog } from '@/components/use-template-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useMarketplace } from '@/hooks/use-marketplace';

export function MarketplacePage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | undefined>();
  const [selected, setSelected] = useState<MarketplaceItemDto | null>(null);
  const marketplace = useMarketplace({ search: search || undefined, category });

  const items = marketplace.data?.items ?? [];

  return (
    <div>
      <PageHeader
        title="Marketplace"
        description="Start from a curated template or a workflow your team published."
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates…"
            className="pl-8"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategory(undefined)}
            className={cn(
              'rounded-full border px-3 py-1 text-xs capitalize transition-colors',
              !category
                ? 'border-primary bg-primary/10 text-primary'
                : 'text-muted-foreground hover:bg-accent',
            )}
          >
            All
          </button>
          {CONNECTOR_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(category === c ? undefined : c)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs capitalize transition-colors',
                category === c
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-accent',
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {marketplace.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No templates match"
          description="Try a different search or category — or publish one of your own workflows as a team template."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item, index) => (
            <motion.div
              key={`${item.source}-${item.id}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index * 0.03, 0.3) }}
            >
              <Card className="flex h-full flex-col transition-shadow hover:shadow-md">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{item.name}</CardTitle>
                    {item.source === 'community' ? (
                      <Badge variant="outline" className="shrink-0 gap-1">
                        <Users className="h-3 w-3" /> Team
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="shrink-0">
                        Curated
                      </Badge>
                    )}
                  </div>
                  <CardDescription className="line-clamp-2">{item.description}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto space-y-3">
                  <div className="flex flex-wrap gap-1">
                    {item.connectors.slice(0, 4).map((c) => (
                      <Badge key={c} variant="secondary" className="text-[10px]">
                        {getConnector(c)?.name ?? c}
                      </Badge>
                    ))}
                    {item.connectors.length > 4 && (
                      <Badge variant="secondary" className="text-[10px]">
                        +{item.connectors.length - 4}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {item.nodeCount} nodes
                      {item.publisherName ? ` · by ${item.publisherName}` : ''}
                    </span>
                    <Button size="sm" onClick={() => setSelected(item)}>
                      Use
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <UseTemplateDialog item={selected} onOpenChange={(open) => !open && setSelected(null)} />
    </div>
  );
}
