import { expect, test } from '@playwright/test';

test.describe('landing page', () => {
  test('renders the hero and primary navigation', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/AutomationHub/i);
    await expect(page.getByRole('link', { name: /sign in/i }).first()).toBeVisible();
    // Hero headline + CTA into the product.
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.getByRole('link', { name: /get started|start free/i }).first()).toBeVisible();
  });

  test('navigates to the login page', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('link', { name: /sign in/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByLabel(/email/i)).toBeVisible();
  });
});
