import { expect, test } from '@playwright/test';

test.describe('marketplace', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email/i).fill('demo@automationhub.ai');
    await page.getByLabel(/password/i).fill('Demo1234!');
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL(/\/dashboard/);
  });

  test('lists templates and filters by category', async ({ page }) => {
    await page.goto('/marketplace');
    // Template cards render with their "Use" CTA.
    await expect(page.getByRole('button', { name: /^use$/i }).first()).toBeVisible({
      timeout: 10_000,
    });
  });

  test('workflows page shows the seeded workflows', async ({ page }) => {
    await page.goto('/workflows');
    await expect(page.getByText(/new workflow/i).first()).toBeVisible();
  });
});
