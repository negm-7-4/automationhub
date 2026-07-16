import { expect, test } from '@playwright/test';

const DEMO_EMAIL = 'demo@automationhub.ai';
const DEMO_PASSWORD = 'Demo1234!';

test.describe('authentication', () => {
  test('demo user signs in and lands on the dashboard', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email/i).fill(DEMO_EMAIL);
    await page.getByLabel(/password/i).fill(DEMO_PASSWORD);
    await page.getByRole('button', { name: /sign in/i }).click();

    await page.waitForURL(/\/dashboard/);
    await expect(page.getByText(/workflows/i).first()).toBeVisible();
  });

  test('rejects wrong credentials with a toast, stays on login', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email/i).fill(DEMO_EMAIL);
    await page.getByLabel(/password/i).fill('WrongPassword1!');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/invalid email or password/i)).toBeVisible();
  });

  test('settings exposes the security (2FA) tab for a signed-in user', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email/i).fill(DEMO_EMAIL);
    await page.getByLabel(/password/i).fill(DEMO_PASSWORD);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL(/\/dashboard/);

    await page.goto('/settings');
    await page.getByRole('tab', { name: /security/i }).click();
    await expect(page.getByText(/two-factor authentication/i).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /enable 2fa/i })).toBeVisible();
  });
});
