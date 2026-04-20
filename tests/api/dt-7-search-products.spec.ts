/**
 * DT-7 — Search products by keyword via API
 * Covers ACs 1-5: multiple valid keywords (data-driven), missing param 400,
 * product schema fields, case-insensitive search.
 */
import { test, expect } from '@playwright/test';
import { API_PATHS, expectAE, parseAEBody } from '../helpers/api';

test.describe('DT-7 Search Products API', () => {
  for (const keyword of ['top', 'tshirt', 'jean']) {
    test(`POST /searchProduct returns results for "${keyword}" @priority:high @type:functional`, async ({ request }) => {
      const res = await request.post(API_PATHS.searchProduct, {
        form: { search_product: keyword },
      });
      const body = await expectAE(res, 200);

      expect(Array.isArray(body.products)).toBe(true);
      expect(body.products!.length).toBeGreaterThan(0);

      for (const p of body.products! as Array<Record<string, unknown>>) {
        expect(p).toHaveProperty('id');
        expect(p).toHaveProperty('name');
        expect(p).toHaveProperty('price');
        expect(p).toHaveProperty('category');
        expect(p).toHaveProperty('brand');
      }
    });
  }

  test('POST without search_product param returns 400 @priority:high @type:regression', async ({ request }) => {
    const res = await request.post(API_PATHS.searchProduct);
    const body = await parseAEBody(res);

    expect(body.responseCode).toBe(400);
    expect(body.message).toContain('search_product parameter is missing');
  });

  test('search is case-insensitive (TOP === top) @priority:medium @type:functional', async ({ request }) => {
    const lower = await request.post(API_PATHS.searchProduct, { form: { search_product: 'top' } });
    const upper = await request.post(API_PATHS.searchProduct, { form: { search_product: 'TOP' } });

    const lowerBody = await expectAE(lower, 200);
    const upperBody = await expectAE(upper, 200);

    const lowerIds = (lowerBody.products as Array<{ id: number }>).map((p) => p.id).sort();
    const upperIds = (upperBody.products as Array<{ id: number }>).map((p) => p.id).sort();
    expect(upperIds).toEqual(lowerIds);
  });
});
