import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Workflow,
  Activity,
  Settings,
  Plug,
  Store,
  CreditCard,
  ScrollText,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/workflows', label: 'Workflows', icon: Workflow },
  { to: '/executions', label: 'Executions', icon: Activity },
  { to: '/marketplace', label: 'Marketplace', icon: Store },
  { to: '/connections', label: 'Connections', icon: Plug },
  { to: '/audit', label: 'Audit log', icon: ScrollText },
  { to: '/billing', label: 'Billing', icon: CreditCard },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r bg-card/40 md:flex">
      <div className="flex h-14 items-center gap-2 border-b px-5">
        <img src="/logo.svg" alt="" className="h-7 w-7" />
        <span className="font-semibold tracking-tight">AutomationHub</span>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground',
              )
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t p-4 text-xs text-muted-foreground">
        <p className="font-medium text-foreground">AutomationHub AI</p>
        <p>Workflow automation, powered by n8n.</p>
      </div>
    </aside>
  );
}
