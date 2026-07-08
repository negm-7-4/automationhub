import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import {
  LayoutDashboard,
  Workflow,
  Activity,
  Settings,
  Plug,
  Moon,
  Sun,
  Store,
  CreditCard,
  Bell,
  ScrollText,
} from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useUiStore } from '@/stores/ui.store';

export function CommandPalette() {
  const navigate = useNavigate();
  const commandOpen = useUiStore((s) => s.commandOpen);
  const setCommandOpen = useUiStore((s) => s.setCommandOpen);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const theme = useUiStore((s) => s.theme);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(!useUiStore.getState().commandOpen);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [setCommandOpen]);

  const go = (to: string) => {
    setCommandOpen(false);
    navigate(to);
  };

  const items = [
    { label: 'Dashboard', icon: LayoutDashboard, action: () => go('/dashboard') },
    { label: 'Workflows', icon: Workflow, action: () => go('/workflows') },
    { label: 'Executions', icon: Activity, action: () => go('/executions') },
    { label: 'Marketplace', icon: Store, action: () => go('/marketplace') },
    { label: 'Connections', icon: Plug, action: () => go('/connections') },
    { label: 'Notifications', icon: Bell, action: () => go('/notifications') },
    { label: 'Audit log', icon: ScrollText, action: () => go('/audit') },
    { label: 'Billing', icon: CreditCard, action: () => go('/billing') },
    { label: 'Settings', icon: Settings, action: () => go('/settings') },
  ];

  return (
    <Dialog open={commandOpen} onOpenChange={setCommandOpen}>
      <DialogContent className="max-w-xl overflow-hidden p-0">
        <Command className="[&_[cmdk-input]]:h-12">
          <Command.Input
            placeholder="Search or jump to…"
            className="w-full border-b bg-transparent px-4 text-sm outline-none placeholder:text-muted-foreground"
          />
          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="px-3 py-6 text-center text-sm text-muted-foreground">
              No results found.
            </Command.Empty>
            <Command.Group heading="Navigation" className="px-1 text-xs text-muted-foreground">
              {items.map((item) => (
                <Command.Item
                  key={item.label}
                  onSelect={item.action}
                  className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm text-foreground aria-selected:bg-accent"
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Command.Item>
              ))}
            </Command.Group>
            <Command.Group heading="Actions" className="px-1 text-xs text-muted-foreground">
              <Command.Item
                onSelect={() => {
                  toggleTheme();
                  setCommandOpen(false);
                }}
                className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm text-foreground aria-selected:bg-accent"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                Toggle theme
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
