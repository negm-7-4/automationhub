import { useState } from 'react';
import { Plug, Plus, Trash2 } from 'lucide-react';
import type { ConnectorDefinition } from '@automationhub/shared';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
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
import {
  useConnections,
  useConnectors,
  useCreateConnection,
  useDeleteConnection,
} from '@/hooks/use-settings';

export function ConnectionsPage() {
  const connectors = useConnectors();
  const connections = useConnections();
  const del = useDeleteConnection();
  const [selected, setSelected] = useState<ConnectorDefinition | null>(null);

  return (
    <div>
      <PageHeader
        title="Connections"
        description="Securely connect the services your workflows automate."
      />

      {connections.isLoading ? (
        <Skeleton className="mb-8 h-24 w-full" />
      ) : connections.data && connections.data.length > 0 ? (
        <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {connections.data.map((conn) => (
            <Card key={conn.id} className="flex items-center justify-between p-4">
              <div className="min-w-0">
                <p className="truncate font-medium">{conn.name}</p>
                <p className="text-xs text-muted-foreground">{conn.connectorId}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="success">{conn.status}</Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => del.mutate(conn.id)}
                  aria-label="Delete connection"
                >
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          className="mb-8"
          icon={Plug}
          title="No connections yet"
          description="Pick a service below to create your first connection."
        />
      )}

      <h2 className="mb-3 text-sm font-medium text-muted-foreground">Available connectors</h2>
      {connectors.isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {connectors.data?.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelected(c)}
              className="flex items-center justify-between rounded-lg border p-3 text-left transition-colors hover:border-primary/50"
            >
              <div>
                <p className="text-sm font-medium">{c.name}</p>
                <p className="text-xs capitalize text-muted-foreground">{c.category}</p>
              </div>
              <Plus className="h-4 w-4 text-muted-foreground" />
            </button>
          ))}
        </div>
      )}

      <CreateConnectionDialog connector={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function CreateConnectionDialog({
  connector,
  onClose,
}: {
  connector: ConnectorDefinition | null;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [token, setToken] = useState('');
  const create = useCreateConnection();

  const submit = async () => {
    if (!connector) return;
    if (!name.trim() || !token.trim()) {
      toast.error('Fill in all fields');
      return;
    }
    try {
      await create.mutateAsync({
        name: name.trim(),
        connectorId: connector.id,
        credentials: { apiKey: token.trim() },
      });
      toast.success('Connection created');
      setName('');
      setToken('');
      onClose();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create connection');
    }
  };

  return (
    <Dialog open={Boolean(connector)} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Connect {connector?.name}</DialogTitle>
          <DialogDescription>
            Credentials are encrypted with AES-256-GCM before they&apos;re stored.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="conn-name">Connection name</Label>
            <Input
              id="conn-name"
              placeholder={`My ${connector?.name} account`}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="conn-token">API key / token</Label>
            <Input
              id="conn-token"
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={create.isPending}>
            {create.isPending && <Spinner />}
            Connect
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
