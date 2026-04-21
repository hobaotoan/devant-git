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
  test('Given a visitor on /login, when the page loads, then the signup form fields (heading, name, email) should be visible @priority:high @type:smoke', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByRole('heading', { name: 'New User Signup!' })).toBeVisible();
    await expect(page.locator('[data-qa="signup-name"]')).toBeVisible();
    await expect(page.locator('[data-qa="signup-email"]')).toBeVisible();
  });

  test('Given a unique name and email, when the initial signup form is submitted, then the full account-details form (password, first name, address) should be shown @priority:high @type:functional', async ({ page }) => {
    await page.goto('/login');
    await page.locator('[data-qa="signup-name"]').fill('Otis Tester');
    await page.locator('[data-qa="signup-email"]').fill(uniqueEmail());
    await page.locator('[data-qa="signup-button"]').click();

    await expect(page.getByText('Enter Account Information')).toBeVisible();
    await expect(page.locator('[data-qa="password"]')).toBeVisible();
    await expect(page.locator('[data-qa="first_name"]')).toBeVisible();
    await expect(page.locator('[data-qa="address"]')).toBeVisible();
  });

  test('Given a new user completes the signup flow, when the account is created, then "Logged in as <user>" should be shown and the account can be deleted @priority:critical @type:smoke', async ({ page }) => {
    const user = buildUser();

    await signupViaUI(page, user);
    await page.locator('[data-qa="continue-button"]').click();

    await expect(page.getByText(`Logged in as ${user.name}`)).toBeVisible();

    await deleteCurrentAccount(page);
  });

  test('Given an email already has an account, when signup is attempted with the same email, then "Email Address already exist!" error should be shown @priority:high @type:functional', async ({ page }) => {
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
