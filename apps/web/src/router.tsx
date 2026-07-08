import { createBrowserRouter } from 'react-router-dom';
import { ProtectedLayout } from '@/components/layout/app-shell';
import { LandingPage } from '@/pages/landing';
import { LoginPage } from '@/pages/login';
import { RegisterPage } from '@/pages/register';
import { OAuthCallbackPage } from '@/pages/oauth-callback';
import { DashboardPage } from '@/pages/dashboard';
import { WorkflowsPage } from '@/pages/workflows';
import { WorkflowDetailPage } from '@/pages/workflow-detail';
import { ExecutionsPage } from '@/pages/executions';
import { MarketplacePage } from '@/pages/marketplace';
import { BillingPage } from '@/pages/billing';
import { NotificationsPage } from '@/pages/notifications';
import { AuditPage } from '@/pages/audit';
import { ConnectionsPage } from '@/pages/connections';
import { SettingsPage } from '@/pages/settings';
import { NotFoundPage } from '@/pages/not-found';

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/auth/callback', element: <OAuthCallbackPage /> },
  {
    element: <ProtectedLayout />,
    children: [
      { path: '/dashboard', element: <DashboardPage /> },
      { path: '/workflows', element: <WorkflowsPage /> },
      { path: '/workflows/:id', element: <WorkflowDetailPage /> },
      { path: '/executions', element: <ExecutionsPage /> },
      { path: '/marketplace', element: <MarketplacePage /> },
      { path: '/billing', element: <BillingPage /> },
      { path: '/notifications', element: <NotificationsPage /> },
      { path: '/audit', element: <AuditPage /> },
      { path: '/connections', element: <ConnectionsPage /> },
      { path: '/settings', element: <SettingsPage /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]);
