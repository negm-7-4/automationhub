import { Link, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  GitBranch,
  Radio,
  ShieldCheck,
  Sparkles,
  Workflow,
  Zap,
} from 'lucide-react';
import {
  CONNECTORS,
  PLAN_LIMITS,
  PLAN_PRICING,
  PlanTier,
  WORKFLOW_TYPES,
} from '@automationhub/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme-toggle';
import { useAuthStore } from '@/stores/auth.store';

const FEATURES = [
  {
    icon: Workflow,
    title: 'Visual workflow builder',
    description: 'Drag, connect and configure nodes on a live canvas — synced straight into n8n.',
  },
  {
    icon: Sparkles,
    title: 'AI workflow assistant',
    description: 'Describe the automation in plain language; get a ready-to-run workflow graph.',
  },
  {
    icon: Radio,
    title: 'Realtime executions',
    description: 'Watch runs stream in live, retry failures in one click, drill into every step.',
  },
  {
    icon: GitBranch,
    title: 'Version history',
    description: 'Every save is a snapshot. Diff, restore and never lose a working automation.',
  },
  {
    icon: ShieldCheck,
    title: 'Enterprise-grade security',
    description: 'AES-256-GCM secrets, hashed API keys, full audit trail, org-scoped everything.',
  },
  {
    icon: Zap,
    title: `${CONNECTORS.length}+ connectors`,
    description: 'OpenAI, Slack, GitHub, Stripe, Postgres and the rest of your stack, first-class.',
  },
];

const PLAN_FEATURES: Record<PlanTier, string[]> = {
  FREE: [
    `${PLAN_LIMITS.FREE.workflows} workflows`,
    `${PLAN_LIMITS.FREE.executionsPerMonth.toLocaleString()} executions/mo`,
    `${PLAN_LIMITS.FREE.members} team members`,
  ],
  PRO: [
    `${PLAN_LIMITS.PRO.workflows} workflows`,
    `${PLAN_LIMITS.PRO.executionsPerMonth.toLocaleString()} executions/mo`,
    `${PLAN_LIMITS.PRO.members} team members`,
    'AI assistant & marketplace',
  ],
  TEAM: [
    `${PLAN_LIMITS.TEAM.workflows} workflows`,
    `${PLAN_LIMITS.TEAM.executionsPerMonth.toLocaleString()} executions/mo`,
    `${PLAN_LIMITS.TEAM.members} team members`,
    'Priority support',
  ],
};

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.5 },
};

export function LandingPage() {
  const status = useAuthStore((s) => s.status);
  if (status === 'authenticated') return <Navigate to="/dashboard" replace />;

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <img src="/logo.svg" alt="" className="h-7 w-7" />
            <span className="font-semibold tracking-tight">AutomationHub AI</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm">
              <Link to="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/register">
                Get started <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,hsl(var(--primary)/0.14),transparent)]"
        />
        <div className="mx-auto max-w-6xl px-4 pb-20 pt-20 text-center sm:pt-28">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Badge variant="secondary" className="mb-5 gap-1.5">
              <Sparkles className="h-3 w-3" /> Powered by self-hosted n8n
            </Badge>
            <h1 className="mx-auto max-w-3xl text-balance text-4xl font-bold tracking-tight sm:text-6xl">
              Automate your business.
              <span className="text-primary"> Visually. With AI.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg">
              Build, run and monitor production automations across {CONNECTORS.length}+ services —
              with a drag-and-drop canvas, an AI copilot, realtime execution logs and team-grade
              security.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg">
                <Link to="/register">
                  Start free <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/login">Live demo — demo@automationhub.ai</Link>
              </Button>
            </div>
          </motion.div>

          {/* Stats strip */}
          <motion.dl
            {...fadeUp}
            className="mx-auto mt-14 grid max-w-3xl grid-cols-2 gap-6 sm:grid-cols-4"
          >
            {[
              [`${CONNECTORS.length}+`, 'Connectors'],
              [`${WORKFLOW_TYPES.length}`, 'Templates'],
              ['<1s', 'Live status'],
              ['AES-256', 'Secrets'],
            ].map(([value, label]) => (
              <div key={label} className="rounded-xl border bg-card/50 p-4">
                <dt className="text-2xl font-bold tabular-nums text-primary">{value}</dt>
                <dd className="text-xs text-muted-foreground">{label}</dd>
              </div>
            ))}
          </motion.dl>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <motion.div {...fadeUp} className="mb-10 text-center">
          <h2 className="text-3xl font-bold tracking-tight">
            Everything a launch-ready SaaS needs
          </h2>
          <p className="mt-2 text-muted-foreground">
            From the first drag to the millionth execution.
          </p>
        </motion.div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, i) => (
            <motion.div
              key={feature.title}
              {...fadeUp}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="rounded-xl border bg-card p-5 transition-shadow hover:shadow-md"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <feature.icon className="h-5 w-5" />
              </div>
              <h3 className="font-semibold">{feature.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Connector wall */}
      <section className="border-y bg-card/30 py-14">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <motion.h2 {...fadeUp} className="text-xl font-semibold">
            Connects to the tools you already use
          </motion.h2>
          <motion.div
            {...fadeUp}
            className="mx-auto mt-6 flex max-w-4xl flex-wrap justify-center gap-2"
          >
            {CONNECTORS.map((c) => (
              <span
                key={c.id}
                className="rounded-full border bg-background px-3 py-1 text-xs text-muted-foreground"
              >
                {c.name}
              </span>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Pricing */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <motion.div {...fadeUp} className="mb-10 text-center">
          <h2 className="text-3xl font-bold tracking-tight">Simple, honest pricing</h2>
          <p className="mt-2 text-muted-foreground">
            Start free. Upgrade when your automations do.
          </p>
        </motion.div>
        <div className="grid gap-4 md:grid-cols-3">
          {([PlanTier.FREE, PlanTier.PRO, PlanTier.TEAM] as const).map((plan, i) => (
            <motion.div
              key={plan}
              {...fadeUp}
              transition={{ duration: 0.4, delay: i * 0.07 }}
              className={`flex flex-col rounded-xl border bg-card p-6 ${
                plan === PlanTier.PRO ? 'border-primary shadow-md' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{plan}</h3>
                {plan === PlanTier.PRO && <Badge>Popular</Badge>}
              </div>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-4xl font-bold tabular-nums">${PLAN_PRICING[plan]}</span>
                <span className="text-sm text-muted-foreground">/month</span>
              </div>
              <ul className="mt-5 flex-1 space-y-2 text-sm">
                {PLAN_FEATURES[plan].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary" /> {f}
                  </li>
                ))}
              </ul>
              <Button
                asChild
                className="mt-6"
                variant={plan === PlanTier.PRO ? 'default' : 'outline'}
              >
                <Link to="/register">Get started</Link>
              </Button>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t bg-card/30">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center">
          <motion.div {...fadeUp}>
            <h2 className="text-3xl font-bold tracking-tight">Ship your first automation today</h2>
            <p className="mx-auto mt-2 max-w-xl text-muted-foreground">
              Sign up, pick a template from the marketplace, and watch it run — all in under five
              minutes.
            </p>
            <Button asChild size="lg" className="mt-6">
              <Link to="/register">
                Create your workspace <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </motion.div>
        </div>
      </section>

      <footer className="border-t py-8 text-center text-xs text-muted-foreground">
        <p>AutomationHub AI — workflow automation, powered by n8n.</p>
      </footer>
    </div>
  );
}
