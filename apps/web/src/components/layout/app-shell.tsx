import { Navigate, Outlet } from 'react-router-dom';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';
import { CommandPalette } from '@/components/command-palette';
import { FullPageSpinner } from '@/components/ui/spinner';
import { useAuthStore } from '@/stores/auth.store';
import { useNotificationSocket } from '@/hooks/use-notifications';

export function ProtectedLayout() {
  const status = useAuthStore((s) => s.status);
  // Live notification toasts + cache refresh for the whole authenticated app.
  useNotificationSocket();

  if (status === 'idle') return <FullPageSpinner />;
  if (status !== 'authenticated') return <Navigate to="/login" replace />;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>
      <CommandPalette />
    </div>
  );
}
