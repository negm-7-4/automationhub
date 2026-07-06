import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
      <div className="pointer-events-none absolute inset-0 opacity-60 [background:radial-gradient(60%_50%_at_50%_-10%,hsl(var(--primary)/0.18),transparent)]" />
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="relative w-full max-w-sm"
      >
        <div className="mb-6 flex items-center gap-2">
          <img src="/logo.svg" alt="" className="h-9 w-9" />
          <span className="text-lg font-semibold tracking-tight">AutomationHub AI</span>
        </div>
        <div className="rounded-2xl border bg-card p-6 shadow-xl">
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
        <div className="mt-4 text-center text-sm text-muted-foreground">{footer}</div>
      </motion.div>
    </div>
  );
}
