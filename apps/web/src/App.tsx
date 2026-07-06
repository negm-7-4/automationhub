import { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from 'react-error-boundary';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import { FullPageSpinner } from '@/components/ui/spinner';
import { ErrorFallback } from '@/components/error-fallback';
import { queryClient } from '@/lib/query-client';
import { router } from '@/router';
import { bootstrapAuth } from '@/hooks/use-auth';

export function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void bootstrapAuth().finally(() => setReady(true));
  }, []);

  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider delayDuration={200}>
          {ready ? <RouterProvider router={router} /> : <FullPageSpinner />}
          <Toaster position="top-right" />
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
