import type { Paginated } from '@automationhub/shared';

/** Standard soft-delete read filter fragment. Spread into a Prisma `where`. */
export const notDeleted = { deletedAt: null } as const;

export interface PageArgs {
  page: number;
  pageSize: number;
}

export function toSkipTake({ page, pageSize }: PageArgs): { skip: number; take: number } {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

export function buildPage<T>(
  items: T[],
  total: number,
  { page, pageSize }: PageArgs,
): Paginated<T> {
  return {
    items,
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
