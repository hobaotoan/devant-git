import { Page, expect } from '@playwright/test';
import type { NewUser } from './user';

/**
 * Complete the full AutomationExercise signup flow via the UI.
 * Ends on the "ACCOUNT CREATED!" confirmation page with the user still on it.
 */
export async function signupViaUI(page: Page, user: NewUser): Promise<void> {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'New User Signup!' })).toBeVisible();

  await page.locator('[data-qa="signup-name"]').fill(user.name);
  await page.locator('[data-qa="signup-email"]').fill(user.email);
  await page.locator('[data-qa="signup-button"]').click();

  await expect(page.getByText('Enter Account Information')).toBeVisible();

  await page.locator(`#id_gender${user.title === 'Mr' ? '1' : '2'}`).check();
  await page.locator('[data-qa="password"]').fill(user.password);
  await page.locator('[data-qa="days"]').selectOption(user.birth_date);
  await page.locator('[data-qa="months"]').selectOption(user.birth_month);
  await page.locator('[data-qa="years"]').selectOption(user.birth_year);

  await page.locator('[data-qa="first_name"]').fill(user.firstname);
  await page.locator('[data-qa="last_name"]').fill(user.lastname);
  await page.locator('[data-qa="company"]').fill(user.company);
  await page.locator('[data-qa="address"]').fill(user.address1);
  await page.locator('[data-qa="address2"]').fill(user.address2);
  await page.locator('[data-qa="country"]').selectOption(user.country);
  await page.locator('[data-qa="state"]').fill(user.state);
  await page.locator('[data-qa="city"]').fill(user.city);
  await page.locator('[data-qa="zipcode"]').fill(user.zipcode);
  await page.locator('[data-qa="mobile_number"]').fill(user.mobile_number);

  await page.locator('[data-qa="create-account"]').click();

  await expect(page.getByText('Account Created!')).toBeVisible();
}

/** Delete the currently logged-in account. Used for cleanup. */
export async function deleteCurrentAccount(page: Page): Promise<void> {
  await page.getByRole('link', { name: ' Delete Account' }).click();
  await expect(page.getByText('Account Deleted!')).toBeVisible();
  await page.locator('[data-qa="continue-button"]').click();
}
