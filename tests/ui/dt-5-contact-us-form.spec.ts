/**
 * DT-5 — Contact us form submission
 * Covers ACs 1-5: form visibility, submission, confirmation dialog,
 * success message, Home navigation, and optional file upload.
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import os from 'os';

test.describe('DT-5 Contact Us', () => {
  test('Given a visitor on /contact_us, when the page loads, then the name, email, subject, and message fields should all be visible @priority:medium @type:smoke', async ({ page }) => {
    await page.goto('/contact_us');

    await expect(page.getByRole('heading', { name: 'Get In Touch' })).toBeVisible();
    await expect(page.locator('[data-qa="name"]')).toBeVisible();
    await expect(page.locator('[data-qa="email"]')).toBeVisible();
    await expect(page.locator('[data-qa="subject"]')).toBeVisible();
    await expect(page.locator('[data-qa="message"]')).toBeVisible();
  });

  test('Given valid contact-form data, when the form is submitted and the confirmation dialog is accepted, then "Success! Your details have been submitted successfully." should be shown @priority:high @type:functional', async ({ page }) => {
    page.once('dialog', (d) => d.accept());

    await page.goto('/contact_us');
    await page.locator('[data-qa="name"]').fill('Otis Tester');
    await page.locator('[data-qa="email"]').fill('otis_tester@example.com');
    await page.locator('[data-qa="subject"]').fill('Automated QA — please ignore');
    await page.locator('[data-qa="message"]').fill('This is an automated test submission from the Otis QA suite.');
    await page.locator('[data-qa="submit-button"]').click();

    await expect(
      page.getByText('Success! Your details have been submitted successfully.'),
    ).toBeVisible();
  });

  test('Given the contact form was submitted successfully, when the Home button is clicked, then the user should be redirected to the homepage and the slider should be visible @priority:medium @type:regression', async ({ page }) => {
    page.once('dialog', (d) => d.accept());

    await page.goto('/contact_us');
    await page.locator('[data-qa="name"]').fill('Otis Tester');
    await page.locator('[data-qa="email"]').fill('otis_tester@example.com');
    await page.locator('[data-qa="subject"]').fill('QA');
    await page.locator('[data-qa="message"]').fill('Msg');
    await page.locator('[data-qa="submit-button"]').click();

    await expect(page.getByText('Success!')).toBeVisible();
    await page.getByRole('link', { name: ' Home' }).first().click();

    await expect(page).toHaveURL(/automationexercise\.com\/?$/);
    await expect(page.locator('#slider')).toBeVisible();
  });

  test('Given a contact form with a file attachment, when the form is submitted, then the success message should be shown @priority:low @type:regression', async ({ page }) => {
    page.once('dialog', (d) => d.accept());

    // Create a tiny temp file so we don't depend on fixtures on disk
    const tmp = path.join(os.tmpdir(), `otis-contact-${Date.now()}.txt`);
    fs.writeFileSync(tmp, 'Otis QA attachment sample');

    await page.goto('/contact_us');
    await page.locator('[data-qa="name"]').fill('Otis Tester');
    await page.locator('[data-qa="email"]').fill('otis_tester@example.com');
    await page.locator('[data-qa="subject"]').fill('With attachment');
    await page.locator('[data-qa="message"]').fill('Attachment test');
    await page.locator('input[name="upload_file"]').setInputFiles(tmp);
    await page.locator('[data-qa="submit-button"]').click();

    await expect(page.getByText('Success!')).toBeVisible();

    fs.unlinkSync(tmp);
  });
});
