/* eslint-disable no-console */
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const DEMO_EMAIL = 'demo@automationhub.ai';
const DEMO_PASSWORD = 'Demo1234!';

async function main(): Promise<void> {
  const passwordHash = await argon2.hash(DEMO_PASSWORD);

  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: { email: DEMO_EMAIL, name: 'Demo User', passwordHash, emailVerified: true },
  });

  let organization = await prisma.organization.findFirst({ where: { slug: 'demo-workspace' } });
  if (!organization) {
    organization = await prisma.organization.create({
      data: { name: 'Demo Workspace', slug: 'demo-workspace' },
    });
    await prisma.membership.create({
      data: { userId: user.id, organizationId: organization.id, role: 'OWNER' },
    });
    await prisma.subscription.create({
      data: { organizationId: organization.id, plan: 'PRO', status: 'ACTIVE' },
    });
  }

  const project = await prisma.project.upsert({
    where: { id: `${organization.id}-demo-project` },
    update: {},
    create: {
      id: `${organization.id}-demo-project`,
      organizationId: organization.id,
      name: 'Growth Automations',
      description: 'Marketing and lifecycle automations',
      color: '#6366f1',
    },
  });

  const sampleGraph = {
    nodes: [
      {
        id: 'trigger',
        name: 'Manual Trigger',
        type: 'n8n-nodes-base.manualTrigger',
        typeVersion: 1,
        position: [240, 300],
        parameters: {},
      },
      {
        id: 'ai',
        name: 'OpenAI',
        type: '@n8n/n8n-nodes-langchain.openAi',
        typeVersion: 1,
        position: [480, 300],
        parameters: {},
      },
    ],
    connections: { 'Manual Trigger': { main: [[{ node: 'OpenAI', type: 'main', index: 0 }]] } },
    settings: { executionOrder: 'v1' },
  };

  const workflowsData = [
    { name: 'AI Content Generation', status: 'ACTIVE' as const, active: true },
    { name: 'Lead Enrichment', status: 'INACTIVE' as const, active: false },
    { name: 'Daily Backup', status: 'DRAFT' as const, active: false },
  ];

  for (const [index, wf] of workflowsData.entries()) {
    const id = `${project.id}-wf-${index}`;
    const workflow = await prisma.workflow.upsert({
      where: { id },
      update: {},
      create: {
        id,
        organizationId: organization.id,
        projectId: project.id,
        name: wf.name,
        status: wf.status,
        active: wf.active,
        graph: sampleGraph,
      },
    });

    // Seed a spread of executions for dashboard visuals.
    const existing = await prisma.execution.count({ where: { workflowId: workflow.id } });
    if (existing === 0) {
      for (let i = 0; i < 12; i += 1) {
        const failed = i % 5 === 0;
        const startedAt = new Date(Date.now() - i * 6 * 3600 * 1000);
        const durationMs = 800 + Math.round(Math.random() * 5000);
        await prisma.execution.create({
          data: {
            organizationId: organization.id,
            workflowId: workflow.id,
            status: failed ? 'FAILED' : 'SUCCESS',
            mode: 'TRIGGER',
            startedAt,
            finishedAt: new Date(startedAt.getTime() + durationMs),
            durationMs,
            error: failed ? 'Node "OpenAI" failed: rate limit exceeded' : null,
          },
        });
      }
    }
  }

  await prisma.auditLog.create({
    data: {
      organizationId: organization.id,
      actorId: user.id,
      action: 'WORKFLOW_CREATED',
      targetType: 'Workflow',
      targetName: 'AI Content Generation',
    },
  });

  // Publish one workflow as a team template so the marketplace shows community items.
  await prisma.workflow.update({
    where: { id: `${project.id}-wf-0` },
    data: { published: true, publishedAt: new Date() },
  });

  // Demo notifications for the bell + notifications page.
  const notificationCount = await prisma.notification.count({
    where: { organizationId: organization.id },
  });
  if (notificationCount === 0) {
    await prisma.notification.createMany({
      data: [
        {
          organizationId: organization.id,
          type: 'WORKFLOW_ACTIVATED',
          title: 'Workflow activated',
          message: '"AI Content Generation" is now live and listening for triggers.',
          level: 'success',
        },
        {
          organizationId: organization.id,
          type: 'EXECUTION_FAILED',
          title: 'Execution failed',
          message: 'Workflow "AI Content Generation" failed: rate limit exceeded',
          level: 'error',
        },
        {
          organizationId: organization.id,
          type: 'SYSTEM',
          title: 'Welcome to AutomationHub',
          message: 'Explore the marketplace to create your first automation in one click.',
          level: 'info',
        },
      ],
    });
  }

  console.log('Seed complete.');
  console.log(`  Demo login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
