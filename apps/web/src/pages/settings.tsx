import { useEffect, useState } from 'react';
import { Copy, KeyRound, Plus, ShieldCheck, ShieldOff, Trash2, Users } from 'lucide-react';
import QRCode from 'qrcode';
import type { ApiKeyDto, MfaSetupDto } from '@automationhub/shared';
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
import { useMfaDisable, useMfaEnable, useMfaSetup } from '@/hooks/use-auth';
import { useAuthStore } from '@/stores/auth.store';

export function SettingsPage() {
  return (
    <div>
      <PageHeader title="Settings" description="Manage secrets, API keys and members." />
      <Tabs defaultValue="secrets">
        <TabsList>
          <TabsTrigger value="secrets">Secrets</TabsTrigger>
          <TabsTrigger value="api-keys">API keys</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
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
        <TabsContent value="security">
          <SecuritySection />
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

function SecuritySection() {
  const user = useAuthStore((s) => s.user);
  const setup = useMfaSetup();
  const enable = useMfaEnable();
  const disable = useMfaDisable();
  const [pending, setPending] = useState<MfaSetupDto | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [disableOpen, setDisableOpen] = useState(false);

  useEffect(() => {
    if (!pending) {
      setQrDataUrl(null);
      return;
    }
    QRCode.toDataURL(pending.otpauthUrl, { margin: 1, width: 192 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(null));
  }, [pending]);

  const startSetup = async () => {
    try {
      setPending(await setup.mutateAsync());
      setCode('');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to start MFA setup');
    }
  };

  const confirmEnable = async () => {
    try {
      await enable.mutateAsync(code);
      toast.success('Two-factor authentication enabled');
      setPending(null);
      setCode('');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Invalid code');
    }
  };

  const confirmDisable = async () => {
    try {
      await disable.mutateAsync(code);
      toast.success('Two-factor authentication disabled');
      setDisableOpen(false);
      setCode('');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Invalid code');
    }
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {user?.totpEnabled ? (
              <ShieldCheck className="mt-0.5 h-5 w-5 text-emerald-500" />
            ) : (
              <ShieldOff className="mt-0.5 h-5 w-5 text-muted-foreground" />
            )}
            <div>
              <p className="text-sm font-medium">Two-factor authentication (TOTP)</p>
              <p className="text-xs text-muted-foreground">
                {user?.totpEnabled
                  ? 'Enabled — a 6-digit code is required at every sign-in.'
                  : 'Protect your account with an authenticator app (Google Authenticator, 1Password, Authy…).'}
              </p>
            </div>
          </div>
          {user?.totpEnabled ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setCode('');
                setDisableOpen(true);
              }}
            >
              Disable
            </Button>
          ) : (
            <Button size="sm" onClick={startSetup} disabled={setup.isPending}>
              {setup.isPending && <Spinner />}
              Enable 2FA
            </Button>
          )}
        </div>
      </CardContent>

      <Dialog open={Boolean(pending)} onOpenChange={(v) => !v && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set up two-factor authentication</DialogTitle>
            <DialogDescription>
              Scan the QR code with your authenticator app, then enter the 6-digit code to confirm.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="TOTP QR code" className="rounded-lg border p-1" />
            ) : (
              <Skeleton className="h-48 w-48" />
            )}
            <div className="w-full space-y-1">
              <p className="text-xs text-muted-foreground">Or enter the secret manually:</p>
              <div className="flex items-center gap-2 rounded-md border bg-muted/40 p-2">
                <code className="flex-1 break-all font-mono text-xs">{pending?.secret}</code>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Copy secret"
                  onClick={() => {
                    if (pending?.secret) {
                      void navigator.clipboard.writeText(pending.secret);
                      toast.success('Secret copied');
                    }
                  }}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="w-full space-y-1.5">
              <Label htmlFor="mfa-enable-code">Confirmation code</Label>
              <Input
                id="mfa-enable-code"
                inputMode="numeric"
                placeholder="123456"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button onClick={confirmEnable} disabled={enable.isPending || code.length !== 6}>
              {enable.isPending && <Spinner />}
              Confirm & enable
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={disableOpen} onOpenChange={setDisableOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disable two-factor authentication</DialogTitle>
            <DialogDescription>
              Enter a current code from your authenticator app to confirm.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="mfa-disable-code">Authentication code</Label>
            <Input
              id="mfa-disable-code"
              inputMode="numeric"
              placeholder="123456"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDisableOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDisable}
              disabled={disable.isPending || code.length !== 6}
            >
              {disable.isPending && <Spinner />}
              Disable
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
