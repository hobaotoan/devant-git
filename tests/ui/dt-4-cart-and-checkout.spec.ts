/**
 * DT-4 — Add product to cart and checkout
 * Covers ACs 1-5: add-to-cart modal, cart contents, checkout address,
 * Place Order success message, and cart-emptied-after-order.
 *
 * Each test spins up a brand-new account so the delivery address is deterministic.
 */
import { test, expect } from '@playwright/test';
import { buildUser } from '../helpers/user';
import { signupViaUI, deleteCurrentAccount } from '../helpers/signup';

test.describe('DT-4 Cart & Checkout', () => {
  test('Given a visitor on /products, when a product is added to cart, then the "Added!" modal should appear and View Cart should open /view_cart with the item row present @priority:high @type:functional', async ({ page }) => {
    await page.goto('/products');

    await page.locator('.features_items .product-image-wrapper').first().hover();
    await page.locator('.features_items .product-image-wrapper').first()
      .locator('a.add-to-cart').first().click();

    await expect(page.getByText('Added!')).toBeVisible();
    await expect(page.getByText('Your product has been added to cart.')).toBeVisible();

    await page.getByRole('link', { name: 'View Cart' }).click();
    await expect(page).toHaveURL(/\/view_cart/);
    await expect(page.locator('#cart_info_table tbody tr').first()).toBeVisible();
  });

  test('Given a product was added to the cart, when /view_cart is opened, then the row should show description, dollar price, quantity, and dollar total @priority:high @type:functional', async ({ page }) => {
    await page.goto('/products');
    await page.locator('.features_items .product-image-wrapper').first().hover();
    await page.locator('.features_items .product-image-wrapper').first()
      .locator('a.add-to-cart').first().click();
    await page.getByRole('link', { name: 'View Cart' }).click();

    const row = page.locator('#cart_info_table tbody tr').first();
    await expect(row.locator('.cart_description')).toBeVisible();
    await expect(row.locator('.cart_price')).toContainText('$');
    await expect(row.locator('.cart_quantity')).toBeVisible();
    await expect(row.locator('.cart_total_price')).toContainText('$');
  });

  test('Given a signed-up user with a product in cart, when the full checkout + payment flow is completed, then an order-placed confirmation should be shown and the cart should be empty afterwards @priority:critical @type:smoke', async ({ page }) => {
    const user = buildUser();
    await signupViaUI(page, user);
    await page.locator('[data-qa="continue-button"]').click();

    // Add a product
    await page.goto('/products');
    await page.locator('.features_items .product-image-wrapper').first().hover();
    await page.locator('.features_items .product-image-wrapper').first()
      .locator('a.add-to-cart').first().click();
    await page.getByRole('link', { name: 'View Cart' }).click();

    await page.getByText('Proceed To Checkout').click();

    // Address block — values came from signup
    await expect(page.getByRole('heading', { name: 'Address Details' })).toBeVisible();
    await expect(page.locator('#address_delivery')).toContainText(user.address1);
    await expect(page.locator('#address_delivery')).toContainText(user.city);

    // Order summary exists
    await expect(page.getByRole('heading', { name: 'Review Your Order' })).toBeVisible();

    await page.locator('textarea[name="message"]').fill('Otis Tester — automated checkout');
    await page.getByRole('link', { name: 'Place Order' }).click();

    await page.locator('[data-qa="name-on-card"]').fill(process.env.CARD_NAME!);
    await page.locator('[data-qa="card-number"]').fill(process.env.CARD_NUMBER!);
    await page.locator('[data-qa="cvc"]').fill(process.env.CARD_CVC!);
    await page.locator('[data-qa="expiry-month"]').fill(process.env.CARD_MONTH!);
    await page.locator('[data-qa="expiry-year"]').fill(process.env.CARD_YEAR!);
    await page.locator('[data-qa="pay-button"]').click();

    await expect(page.getByText(/Order Placed!|Congratulations! Your order has been confirmed/i)).toBeVisible();

    // Cart is emptied after order
    await page.goto('/view_cart');
    await expect(page.getByText('Cart is empty!')).toBeVisible();

    await deleteCurrentAccount(page);
  });
});
