import { CONNECTORS, type ConnectorCategory } from '@automationhub/shared';

export interface CatalogNode {
  /** Stable palette id (connector id, or a core-trigger id). */
  key: string;
  name: string;
  n8nNodeType: string;
  category: ConnectorCategory | 'trigger';
  requiresAuth: boolean;
}

/** Trigger nodes aren't connectors but every workflow needs one. */
export const CORE_TRIGGERS: CatalogNode[] = [
  {
    key: 'manual-trigger',
    name: 'Manual Trigger',
    n8nNodeType: 'n8n-nodes-base.manualTrigger',
    category: 'trigger',
    requiresAuth: false,
  },
  {
    key: 'webhook-trigger',
    name: 'Webhook',
    n8nNodeType: 'n8n-nodes-base.webhook',
    category: 'trigger',
    requiresAuth: false,
  },
  {
    key: 'schedule-trigger',
    name: 'Schedule',
    n8nNodeType: 'n8n-nodes-base.scheduleTrigger',
    category: 'trigger',
    requiresAuth: false,
  },
];

export const CATALOG: CatalogNode[] = [
  ...CORE_TRIGGERS,
  ...CONNECTORS.map((c) => ({
    key: c.id,
    name: c.name,
    n8nNodeType: c.n8nNodeType,
    category: c.category,
    requiresAuth: c.requiresAuth,
  })),
];

const BY_NODE_TYPE = new Map(CATALOG.map((c) => [c.n8nNodeType, c]));
const BY_KEY = new Map(CATALOG.map((c) => [c.key, c]));

export function catalogByNodeType(nodeType: string): CatalogNode | undefined {
  return BY_NODE_TYPE.get(nodeType);
}

export function catalogByKey(key: string): CatalogNode | undefined {
  return BY_KEY.get(key);
}

export const CATALOG_CATEGORIES: (ConnectorCategory | 'trigger')[] = [
  'trigger',
  'ai',
  'communication',
  'productivity',
  'developer',
  'commerce',
  'database',
  'storage',
  'marketing',
  'core',
];
