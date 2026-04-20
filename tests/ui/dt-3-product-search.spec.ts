/**
 * DT-3 — Product search and detail view
 * Covers ACs 1-5: listing visibility, keyword search, Searched Products heading,
 * product detail fields, and empty-search behaviour.
 */
import { test, expect } from '@playwright/test';

test.describe('DT-3 Product Search', () => {
  test('products page lists all products with name and price @priority:high @type:smoke', async ({ page }) => {
    await page.goto('/products');

    await expect(page.getByRole('heading', { name: 'All Products' })).toBeVisible();
    const cards = page.locator('.features_items .product-image-wrapper');
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThan(0);

    // At least the first product shows a price
    await expect(cards.first().locator('.productinfo p')).toBeVisible();
    await expect(cards.first().locator('.productinfo h2')).toContainText('$');
  });

  test('keyword search returns only matching products @priority:critical @type:functional', async ({ page }) => {
    await page.goto('/products');

    await page.locator('#search_product').fill('top');
    await page.locator('#submit_search').click();

    await expect(page.getByRole('heading', { name: 'Searched Products' })).toBeVisible();

    const results = page.locator('.features_items .product-image-wrapper');
    const count = await results.count();
    expect(count).toBeGreaterThan(0);

    // Every visible result title should contain "top" (case-insensitive)
    const titles = await results.locator('.productinfo p').allTextContents();
    for (const t of titles) {
      expect(t.toLowerCase()).toContain('top');
    }
  });

  test('product detail page shows all required fields @priority:critical @type:functional', async ({ page }) => {
    await page.goto('/products');

    await page.locator('.features_items .product-image-wrapper').first()
      .locator('a', { hasText: 'View Product' }).click();

    await expect(page).toHaveURL(/\/product_details\/\d+/);
    const info = page.locator('.product-information');
    await expect(info.locator('h2')).toBeVisible();                 // name
    await expect(info.getByText(/Category:/)).toBeVisible();
    await expect(info.locator('span span')).toContainText('$');     // price
    await expect(info.getByText(/Availability:/)).toBeVisible();
    await expect(info.getByText(/Condition:/)).toBeVisible();
    await expect(info.getByText(/Brand:/)).toBeVisible();
  });

  test('empty search shows results section (all products) @priority:medium @type:regression', async ({ page }) => {
    await page.goto('/products');

    await page.locator('#search_product').fill('');
    await page.locator('#submit_search').click();

    // AE shows the All Products list — confirm the grid is still populated
    const cards = page.locator('.features_items .product-image-wrapper');
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThan(0);
  });
});
