import { randomBytes } from 'node:crypto';

/** Turns a display name into a URL-safe slug base. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

/** Appends short random entropy to keep slugs unique without a DB round-trip. */
export function uniqueSlug(input: string): string {
  const base = slugify(input) || 'org';
  return `${base}-${randomBytes(3).toString('hex')}`;
}
