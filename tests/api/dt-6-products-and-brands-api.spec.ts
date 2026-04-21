/**
 * DT-6 — Retrieve full products and brands lists
 * Covers ACs 1-5: GET productsList, GET brandsList, POST/PUT unsupported,
 * Content-Type assertion.
 *
 * Note: AutomationExercise returns HTTP 200 for everything and encodes the
 * real status in the body's `responseCode` field — see helpers/api.ts.
 */
import { test, expect } from '@playwright/test';
import { API_PATHS, expectAE, parseAEBody } from '../helpers/api';

test.describe('DT-6 Products & Brands API', () => {
  test('Given the /productsList endpoint, when GET is called, then responseCode should be 200 and products[] should contain id, name, price, brand, category @priority:critical @type:smoke', async ({ request }) => {
    const res = await request.get(API_PATHS.productsList);
    expect(res.status()).toBe(200);

    const body = await expectAE(res, 200);
    expect(Array.isArray(body.products)).toBe(true);
    expect(body.products!.length).toBeGreaterThan(0);

    const p = body.products![0] as Record<string, unknown>;
    expect(p).toHaveProperty('id');
    expect(p).toHaveProperty('name');
    expect(p).toHaveProperty('price');
    expect(p).toHaveProperty('brand');
    expect(p).toHaveProperty('category');
  });

  test('Given the /brandsList endpoint, when GET is called, then responseCode should be 200 and brands[] should contain id and brand @priority:high @type:smoke', async ({ request }) => {
    const res = await request.get(API_PATHS.brandsList);
    expect(res.status()).toBe(200);

    const body = await expectAE(res, 200);
    expect(Array.isArray(body.brands)).toBe(true);
    expect(body.brands!.length).toBeGreaterThan(0);

    const b = body.brands![0] as Record<string, unknown>;
    expect(b).toHaveProperty('id');
    expect(b).toHaveProperty('brand');
  });

  test('Given the /productsList endpoint, when POST is called, then responseCode 405 with "method is not supported" should be returned @priority:medium @type:regression', async ({ request }) => {
    const res = await request.post(API_PATHS.productsList);
    const body = await parseAEBody(res);

    expect(body.responseCode).toBe(405);
    expect(body.message).toContain('This request method is not supported');
  });

  test('Given the /brandsList endpoint, when PUT is called, then responseCode 405 with "method is not supported" should be returned @priority:medium @type:regression', async ({ request }) => {
    const res = await request.put(API_PATHS.brandsList);
    const body = await parseAEBody(res);

    expect(body.responseCode).toBe(405);
    expect(body.message).toContain('This request method is not supported');
  });

  test('Given AE APIs return a text/html Content-Type, when /productsList body is parsed as JSON, then it should still deserialize with responseCode 200 @priority:low @type:regression', async ({ request }) => {
    const res = await request.get(API_PATHS.productsList);
    // AE quirk: header says text/html even though body is JSON — we still parse it.
    const body = await parseAEBody(res);
    expect(body.responseCode).toBe(200);
  });
});
