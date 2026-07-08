// ---------------------------------------------------------------------------
// Static catalogs shared by API and web: supported connectors and the
// curated workflow-type templates. The `n8nNodeType` maps our connector id to
// the concrete n8n node so the builder/marketplace can scaffold real nodes.
// ---------------------------------------------------------------------------

/** Global HTTP prefix applied by the API (routes live under /api/...). */
export const API_PREFIX = 'api';

export type ConnectorCategory =
  | 'ai'
  | 'communication'
  | 'productivity'
  | 'developer'
  | 'commerce'
  | 'database'
  | 'storage'
  | 'marketing'
  | 'core';

export interface ConnectorDefinition {
  id: string;
  name: string;
  category: ConnectorCategory;
  /** Primary n8n node type used when scaffolding a node for this connector. */
  n8nNodeType: string;
  /** Whether this connector requires a stored Connection (credentials). */
  requiresAuth: boolean;
}

export const CONNECTORS: readonly ConnectorDefinition[] = [
  // --- AI ---
  {
    id: 'openai',
    name: 'OpenAI',
    category: 'ai',
    n8nNodeType: '@n8n/n8n-nodes-langchain.openAi',
    requiresAuth: true,
  },
  {
    id: 'anthropic',
    name: 'Claude',
    category: 'ai',
    n8nNodeType: '@n8n/n8n-nodes-langchain.anthropic',
    requiresAuth: true,
  },
  {
    id: 'gemini',
    name: 'Gemini',
    category: 'ai',
    n8nNodeType: '@n8n/n8n-nodes-langchain.googleGemini',
    requiresAuth: true,
  },
  // --- Communication ---
  {
    id: 'discord',
    name: 'Discord',
    category: 'communication',
    n8nNodeType: 'n8n-nodes-base.discord',
    requiresAuth: true,
  },
  {
    id: 'slack',
    name: 'Slack',
    category: 'communication',
    n8nNodeType: 'n8n-nodes-base.slack',
    requiresAuth: true,
  },
  {
    id: 'telegram',
    name: 'Telegram',
    category: 'communication',
    n8nNodeType: 'n8n-nodes-base.telegram',
    requiresAuth: true,
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Cloud API',
    category: 'communication',
    n8nNodeType: 'n8n-nodes-base.whatsApp',
    requiresAuth: true,
  },
  {
    id: 'gmail',
    name: 'Gmail',
    category: 'communication',
    n8nNodeType: 'n8n-nodes-base.gmail',
    requiresAuth: true,
  },
  {
    id: 'twilio',
    name: 'Twilio',
    category: 'communication',
    n8nNodeType: 'n8n-nodes-base.twilio',
    requiresAuth: true,
  },
  // --- Productivity ---
  {
    id: 'google-sheets',
    name: 'Google Sheets',
    category: 'productivity',
    n8nNodeType: 'n8n-nodes-base.googleSheets',
    requiresAuth: true,
  },
  {
    id: 'google-drive',
    name: 'Google Drive',
    category: 'storage',
    n8nNodeType: 'n8n-nodes-base.googleDrive',
    requiresAuth: true,
  },
  {
    id: 'google-calendar',
    name: 'Google Calendar',
    category: 'productivity',
    n8nNodeType: 'n8n-nodes-base.googleCalendar',
    requiresAuth: true,
  },
  {
    id: 'notion',
    name: 'Notion',
    category: 'productivity',
    n8nNodeType: 'n8n-nodes-base.notion',
    requiresAuth: true,
  },
  {
    id: 'clickup',
    name: 'ClickUp',
    category: 'productivity',
    n8nNodeType: 'n8n-nodes-base.clickUp',
    requiresAuth: true,
  },
  {
    id: 'linear',
    name: 'Linear',
    category: 'productivity',
    n8nNodeType: 'n8n-nodes-base.linear',
    requiresAuth: true,
  },
  {
    id: 'airtable',
    name: 'Airtable',
    category: 'productivity',
    n8nNodeType: 'n8n-nodes-base.airtable',
    requiresAuth: true,
  },
  // --- Developer ---
  {
    id: 'github',
    name: 'GitHub',
    category: 'developer',
    n8nNodeType: 'n8n-nodes-base.github',
    requiresAuth: true,
  },
  {
    id: 'gitlab',
    name: 'GitLab',
    category: 'developer',
    n8nNodeType: 'n8n-nodes-base.gitlab',
    requiresAuth: true,
  },
  // --- Commerce ---
  {
    id: 'stripe',
    name: 'Stripe',
    category: 'commerce',
    n8nNodeType: 'n8n-nodes-base.stripe',
    requiresAuth: true,
  },
  {
    id: 'paypal',
    name: 'PayPal',
    category: 'commerce',
    n8nNodeType: 'n8n-nodes-base.payPal',
    requiresAuth: true,
  },
  {
    id: 'shopify',
    name: 'Shopify',
    category: 'commerce',
    n8nNodeType: 'n8n-nodes-base.shopify',
    requiresAuth: true,
  },
  {
    id: 'woocommerce',
    name: 'WooCommerce',
    category: 'commerce',
    n8nNodeType: 'n8n-nodes-base.wooCommerce',
    requiresAuth: true,
  },
  // --- Database ---
  {
    id: 'supabase',
    name: 'Supabase',
    category: 'database',
    n8nNodeType: 'n8n-nodes-base.supabase',
    requiresAuth: true,
  },
  {
    id: 'firebase',
    name: 'Firebase',
    category: 'database',
    n8nNodeType: 'n8n-nodes-base.googleFirebaseRealtimeDatabase',
    requiresAuth: true,
  },
  {
    id: 'mongodb',
    name: 'MongoDB',
    category: 'database',
    n8nNodeType: 'n8n-nodes-base.mongoDb',
    requiresAuth: true,
  },
  {
    id: 'postgres',
    name: 'PostgreSQL',
    category: 'database',
    n8nNodeType: 'n8n-nodes-base.postgres',
    requiresAuth: true,
  },
  {
    id: 'mysql',
    name: 'MySQL',
    category: 'database',
    n8nNodeType: 'n8n-nodes-base.mySql',
    requiresAuth: true,
  },
  {
    id: 'redis',
    name: 'Redis',
    category: 'database',
    n8nNodeType: 'n8n-nodes-base.redis',
    requiresAuth: true,
  },
  // --- Storage ---
  {
    id: 'aws-s3',
    name: 'AWS S3',
    category: 'storage',
    n8nNodeType: 'n8n-nodes-base.awsS3',
    requiresAuth: true,
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    category: 'storage',
    n8nNodeType: 'n8n-nodes-base.dropbox',
    requiresAuth: true,
  },
  {
    id: 'onedrive',
    name: 'OneDrive',
    category: 'storage',
    n8nNodeType: 'n8n-nodes-base.microsoftOneDrive',
    requiresAuth: true,
  },
  // --- Marketing / CRM ---
  {
    id: 'hubspot',
    name: 'HubSpot',
    category: 'marketing',
    n8nNodeType: 'n8n-nodes-base.hubspot',
    requiresAuth: true,
  },
  {
    id: 'salesforce',
    name: 'Salesforce',
    category: 'marketing',
    n8nNodeType: 'n8n-nodes-base.salesforce',
    requiresAuth: true,
  },
  {
    id: 'mailchimp',
    name: 'Mailchimp',
    category: 'marketing',
    n8nNodeType: 'n8n-nodes-base.mailchimp',
    requiresAuth: true,
  },
  // --- Core / protocol ---
  {
    id: 'rss',
    name: 'RSS',
    category: 'core',
    n8nNodeType: 'n8n-nodes-base.rssFeedRead',
    requiresAuth: false,
  },
  {
    id: 'http',
    name: 'HTTP Request',
    category: 'core',
    n8nNodeType: 'n8n-nodes-base.httpRequest',
    requiresAuth: false,
  },
  {
    id: 'webhook',
    name: 'Webhook',
    category: 'core',
    n8nNodeType: 'n8n-nodes-base.webhook',
    requiresAuth: false,
  },
  {
    id: 'ftp',
    name: 'FTP',
    category: 'core',
    n8nNodeType: 'n8n-nodes-base.ftp',
    requiresAuth: true,
  },
  {
    id: 'sftp',
    name: 'SFTP',
    category: 'core',
    n8nNodeType: 'n8n-nodes-base.ftp',
    requiresAuth: true,
  },
];

export const CONNECTOR_IDS = CONNECTORS.map((c) => c.id);

export const CONNECTOR_CATEGORIES = [
  'ai',
  'communication',
  'productivity',
  'developer',
  'commerce',
  'database',
  'storage',
  'marketing',
  'core',
] as const satisfies readonly ConnectorCategory[];
export type ConnectorId = (typeof CONNECTORS)[number]['id'];

export function getConnector(id: string): ConnectorDefinition | undefined {
  return CONNECTORS.find((c) => c.id === id);
}

/** Curated workflow templates surfaced in the "New workflow" gallery. */
export interface WorkflowTypeDefinition {
  id: string;
  name: string;
  description: string;
  connectors: string[];
}

export const WORKFLOW_TYPES: readonly WorkflowTypeDefinition[] = [
  {
    id: 'email-automation',
    name: 'Email Automation',
    description: 'Trigger, personalize and send transactional or drip emails.',
    connectors: ['gmail', 'openai'],
  },
  {
    id: 'lead-generation',
    name: 'Lead Generation',
    description: 'Capture, enrich and route inbound leads to your CRM.',
    connectors: ['webhook', 'hubspot', 'google-sheets'],
  },
  {
    id: 'crm-automation',
    name: 'CRM Automation',
    description: 'Keep contacts, deals and pipelines in sync automatically.',
    connectors: ['salesforce', 'slack'],
  },
  {
    id: 'ai-content-generation',
    name: 'AI Content Generation',
    description: 'Generate posts, copy and assets with LLMs on a schedule.',
    connectors: ['openai', 'notion'],
  },
  {
    id: 'ai-customer-support',
    name: 'AI Customer Support',
    description: 'Auto-draft and triage support replies from any inbox.',
    connectors: ['gmail', 'anthropic'],
  },
  {
    id: 'invoice-automation',
    name: 'Invoice Automation',
    description: 'Create, send and reconcile invoices end to end.',
    connectors: ['stripe', 'gmail'],
  },
  {
    id: 'social-media-scheduling',
    name: 'Social Media Scheduling',
    description: 'Queue and publish content across channels.',
    connectors: ['discord', 'telegram'],
  },
  {
    id: 'backup-automation',
    name: 'Backup Automation',
    description: 'Snapshot data and files to object storage on a schedule.',
    connectors: ['postgres', 'aws-s3'],
  },
  {
    id: 'database-sync',
    name: 'Database Sync',
    description: 'Replicate rows between databases with transforms.',
    connectors: ['postgres', 'mongodb'],
  },
  {
    id: 'github-ci-notifications',
    name: 'GitHub CI Notifications',
    description: 'Post build and CI results to your team channels.',
    connectors: ['github', 'slack'],
  },
  {
    id: 'deployment-notifications',
    name: 'Deployment Notifications',
    description: 'Announce deploys and rollbacks automatically.',
    connectors: ['github', 'discord'],
  },
  {
    id: 'customer-onboarding',
    name: 'Customer Onboarding',
    description: 'Drive new-user onboarding steps and reminders.',
    connectors: ['gmail', 'notion'],
  },
  {
    id: 'marketing-campaigns',
    name: 'Marketing Campaigns',
    description: 'Orchestrate multi-step marketing sequences.',
    connectors: ['mailchimp', 'hubspot'],
  },
  {
    id: 'data-scraping',
    name: 'Data Scraping',
    description: 'Fetch, parse and store web data on a cadence.',
    connectors: ['http', 'google-sheets'],
  },
  {
    id: 'document-processing',
    name: 'Document Processing',
    description: 'Extract and route data from incoming documents.',
    connectors: ['google-drive', 'openai'],
  },
  {
    id: 'ai-summarization',
    name: 'AI Summarization',
    description: 'Summarize long content into digestible briefs.',
    connectors: ['openai', 'slack'],
  },
  {
    id: 'translation',
    name: 'Translation',
    description: 'Translate content across languages automatically.',
    connectors: ['openai', 'notion'],
  },
  {
    id: 'meeting-notes',
    name: 'Meeting Notes',
    description: 'Transcribe and summarize meetings into notes.',
    connectors: ['google-calendar', 'anthropic'],
  },
  {
    id: 'sales-pipeline',
    name: 'Sales Pipeline',
    description: 'Advance deals and notify owners on stage changes.',
    connectors: ['salesforce', 'slack'],
  },
];
