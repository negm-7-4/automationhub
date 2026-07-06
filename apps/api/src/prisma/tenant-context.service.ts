import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';

export interface TenantStore {
  organizationId?: string;
  userId?: string;
  requestId?: string;
}

/**
 * Request-scoped tenant context backed by AsyncLocalStorage. Populated by the
 * auth/org guards and consumed for audit logging, correlation ids and as a
 * defense-in-depth source of the active organization. Tenant isolation on
 * queries is still enforced explicitly in each service (organizationId in the
 * where clause) — this context is the ambient companion, not the sole guard.
 */
@Injectable()
export class TenantContextService {
  private readonly als = new AsyncLocalStorage<TenantStore>();

  run<T>(store: TenantStore, callback: () => T): T {
    return this.als.run(store, callback);
  }

  get store(): TenantStore | undefined {
    return this.als.getStore();
  }

  set<K extends keyof TenantStore>(key: K, value: TenantStore[K]): void {
    const store = this.als.getStore();
    if (store) store[key] = value;
  }

  get organizationId(): string | undefined {
    return this.als.getStore()?.organizationId;
  }

  get userId(): string | undefined {
    return this.als.getStore()?.userId;
  }

  get requestId(): string | undefined {
    return this.als.getStore()?.requestId;
  }
}
