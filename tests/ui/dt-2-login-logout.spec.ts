/**
 * DT-2 — Login and logout with valid credentials
 * Covers ACs 1-4: valid login, invalid credential error, logout, no session persistence.
 *
 * Each test creates+deletes its own account so the suite is self-contained and
 * doesn't depend on an env-provided pre-seeded user.
 */
import { test, expect } from '@playwright/test';
import { buildUser } from '../helpers/user';
import { signupViaUI, deleteCurrentAccount } from '../helpers/signup';

test.describe('DT-2 Login / Logout', () => {
  test('valid credentials log the user in @priority:critical @type:smoke', async ({ page }) => {
    const user = buildUser();
    await signupViaUI(page, user);
    await page.locator('[data-qa="continue-button"]').click();
    await page.getByRole('link', { name: ' Logout' }).click();

    await page.goto('/login');
    await page.locator('[data-qa="login-email"]').fill(user.email);
    await page.locator('[data-qa="login-password"]').fill(user.password);
    await page.locator('[data-qa="login-button"]').click();

    await expect(page).toHaveURL(/automationexercise\.com\/?$/);
    await expect(page.getByText(`Logged in as ${user.name}`)).toBeVisible();

    await deleteCurrentAccount(page);
  });

  test('invalid credentials show inline error @priority:high @type:functional', async ({ page }) => {
    await page.goto('/login');
    await page.locator('[data-qa="login-email"]').fill('does-not-exist@example.com');
    await page.locator('[data-qa="login-password"]').fill('WrongPass!123');
    await page.locator('[data-qa="login-button"]').click();

    await expect(page.getByText('Your email or password is incorrect!')).toBeVisible();
    await expect(page.getByRole('link', { name: ' Logout' })).toHaveCount(0);
  });

  test('logout ends the session and redirects to /login @priority:high @type:smoke', async ({ page }) => {
    const user = buildUser();
    await signupViaUI(page, user);
    await page.locator('[data-qa="continue-button"]').click();

    await page.getByRole('link', { name: ' Logout' }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Login to your account' })).toBeVisible();

    // Cleanup: log back in and delete
    await page.locator('[data-qa="login-email"]').fill(user.email);
    await page.locator('[data-qa="login-password"]').fill(user.password);
    await page.locator('[data-qa="login-button"]').click();
    await deleteCurrentAccount(page);
  });

  test('session is not restored after logout by navigating back @priority:medium @type:regression', async ({ page, context }) => {
    const user = buildUser();
    await signupViaUI(page, user);
    await page.locator('[data-qa="continue-button"]').click();
    await page.getByRole('link', { name: ' Logout' }).click();

    // New tab — no session
    const fresh = await context.newPage();
    await fresh.goto('/');
    await expect(fresh.getByRole('link', { name: ' Signup / Login' })).toBeVisible();
    await expect(fresh.getByText(`Logged in as ${user.name}`)).toHaveCount(0);
    await fresh.close();

    // Cleanup
    await page.goto('/login');
    await page.locator('[data-qa="login-email"]').fill(user.email);
    await page.locator('[data-qa="login-password"]').fill(user.password);
    await page.locator('[data-qa="login-button"]').click();
    await deleteCurrentAccount(page);
  });
});
