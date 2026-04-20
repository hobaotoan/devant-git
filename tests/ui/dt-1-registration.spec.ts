/**
 * DT-1 — User registration with valid details
 * As a new visitor, register an account via the full signup flow.
 *
 * Covers ACs 1-6: form visibility, successful creation, duplicate-email error,
 * logged-in header, and delete-account confirmation.
 */
import { test, expect } from '@playwright/test';
import { buildUser, uniqueEmail } from '../helpers/user';
import { signupViaUI, deleteCurrentAccount } from '../helpers/signup';

test.describe('DT-1 Registration', () => {
  test('signup form is visible on /login @priority:high @type:smoke', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByRole('heading', { name: 'New User Signup!' })).toBeVisible();
    await expect(page.locator('[data-qa="signup-name"]')).toBeVisible();
    await expect(page.locator('[data-qa="signup-email"]')).toBeVisible();
  });

  test('full registration form appears after submitting name + email @priority:high @type:functional', async ({ page }) => {
    await page.goto('/login');
    await page.locator('[data-qa="signup-name"]').fill('Otis Tester');
    await page.locator('[data-qa="signup-email"]').fill(uniqueEmail());
    await page.locator('[data-qa="signup-button"]').click();

    await expect(page.getByText('Enter Account Information')).toBeVisible();
    await expect(page.locator('[data-qa="password"]')).toBeVisible();
    await expect(page.locator('[data-qa="first_name"]')).toBeVisible();
    await expect(page.locator('[data-qa="address"]')).toBeVisible();
  });

  test('register, see ACCOUNT CREATED, login state, then delete @priority:critical @type:smoke', async ({ page }) => {
    const user = buildUser();

    await signupViaUI(page, user);
    await page.locator('[data-qa="continue-button"]').click();

    await expect(page.getByText(`Logged in as ${user.name}`)).toBeVisible();

    await deleteCurrentAccount(page);
  });

  test('duplicate email shows inline error @priority:high @type:functional', async ({ page }) => {
    const user = buildUser();
    // First registration — seed the duplicate
    await signupViaUI(page, user);
    await page.locator('[data-qa="continue-button"]').click();
    await page.getByRole('link', { name: ' Logout' }).click();

    // Second registration with same email
    await page.goto('/login');
    await page.locator('[data-qa="signup-name"]').fill(user.name);
    await page.locator('[data-qa="signup-email"]').fill(user.email);
    await page.locator('[data-qa="signup-button"]').click();

    await expect(page.getByText('Email Address already exist!')).toBeVisible();

    // Cleanup: log back in and delete so we don't leak accounts
    await page.locator('[data-qa="login-email"]').fill(user.email);
    await page.locator('[data-qa="login-password"]').fill(user.password);
    await page.locator('[data-qa="login-button"]').click();
    await expect(page.getByText(`Logged in as ${user.name}`)).toBeVisible();
    await deleteCurrentAccount(page);
  });
});
