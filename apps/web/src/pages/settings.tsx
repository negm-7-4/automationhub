import { useState } from 'react';
import { Copy, KeyRound, Plus, Trash2, Users } from 'lucide-react';
import type { ApiKeyDto } from '@automationhub/shared';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  useApiKeys,
  useCreateApiKey,
  useCreateSecret,
  useDeleteSecret,
  useMembers,
  useRevokeApiKey,
  useSecrets,
} from '@/hooks/use-settings';

export function SettingsPage() {
  return (
    <div>
      <PageHeader title="Settings" description="Manage secrets, API keys and members." />
      <Tabs defaultValue="secrets">
        <TabsList>
          <TabsTrigger value="secrets">Secrets</TabsTrigger>
          <TabsTrigger value="api-keys">API keys</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
        </TabsList>
        <TabsContent value="secrets">
          <SecretsSection />
        </TabsContent>
        <TabsContent value="api-keys">
          <ApiKeysSection />
        </TabsContent>
        <TabsContent value="members">
          <MembersSection />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SecretsSection() {
  const secrets = useSecrets();
  const create = useCreateSecret();
  const del = useDeleteSecret();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ key: '', value: '', description: '' });

  const submit = async () => {
    try {
      await create.mutateAsync({
        key: form.key.trim(),
        value: form.value,
        description: form.description || undefined,
      });
      toast.success('Secret saved');
      setForm({ key: '', value: '', description: '' });
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to save secret');
    }
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="mb-4 flex justify-end">
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New secret
          </Button>
        </div>
        {secrets.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : secrets.data && secrets.data.length > 0 ? (
          <div className="divide-y rounded-lg border">
            {secrets.data.map((s) => (
              <div key={s.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="font-mono text-sm font-medium">{s.key}</p>
                  <p className="text-xs text-muted-foreground">
                    {s.preview} {s.description && `· ${s.description}`}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => del.mutate(s.id)}
                  aria-label="Delete"
                >
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">No secrets yet.</p>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New secret</DialogTitle>
            <DialogDescription>Encrypted at rest with AES-256-GCM.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="s-key">Key</Label>
              <Input
                id="s-key"
                placeholder="STRIPE_API_KEY"
                value={form.key}
                onChange={(e) => setForm({ ...form, key: e.target.value.toUpperCase() })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-value">Value</Label>
              <Input
                id="s-value"
                type="password"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-desc">Description (optional)</Label>
              <Input
                id="s-desc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={create.isPending}>
              {create.isPending && <Spinner />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function ApiKeysSection() {
  const keys = useApiKeys();
  const create = useCreateApiKey();
  const revoke = useRevokeApiKey();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [created, setCreated] = useState<ApiKeyDto | null>(null);

  const submit = async () => {
    try {
      const key = await create.mutateAsync({ name: name.trim() });
      setCreated(key);
      setName('');
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create key');
    }
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="mb-4 flex justify-end">
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New API key
          </Button>
        </div>
        {keys.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : keys.data && keys.data.length > 0 ? (
          <div className="divide-y rounded-lg border">
            {keys.data.map((k) => (
              <div key={k.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium">{k.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">ah_{k.prefix}_••••</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground">
                    {k.lastUsedAt
                      ? `used ${new Date(k.lastUsedAt).toLocaleDateString()}`
                      : 'never used'}
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => revoke.mutate(k.id)}>
                    Revoke
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center py-8 text-center">
            <KeyRound className="mb-2 h-6 w-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No API keys yet.</p>
          </div>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New API key</DialogTitle>
            <DialogDescription>Grant programmatic access to your workspace.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="k-name">Name</Label>
            <Input
              id="k-name"
              placeholder="CI pipeline"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={create.isPending}>
              {create.isPending && <Spinner />}
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(created)} onOpenChange={(v) => !v && setCreated(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Copy your API key</DialogTitle>
            <DialogDescription>
              This is the only time the full key is shown. Store it securely.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 rounded-md border bg-muted/40 p-3">
            <code className="flex-1 break-all font-mono text-xs">{created?.token}</code>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                if (created?.token) {
                  void navigator.clipboard.writeText(created.token);
                  toast.success('Copied to clipboard');
                }
              }}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <DialogFooter>
            <Button onClick={() => setCreated(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function MembersSection() {
  const members = useMembers();

  return (
    <Card>
      <CardContent className="pt-6">
        {members.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : members.data && members.data.length > 0 ? (
          <div className="divide-y rounded-lg border">
            {members.data.map((m) => (
              <div key={m.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium">{m.user.name}</p>
                  <p className="text-xs text-muted-foreground">{m.user.email}</p>
                </div>
                <Badge variant={m.role === 'OWNER' ? 'default' : 'secondary'}>{m.role}</Badge>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center py-8 text-center">
            <Users className="mb-2 h-6 w-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No members found.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
