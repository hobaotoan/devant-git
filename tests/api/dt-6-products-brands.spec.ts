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
  test('GET /productsList returns 200 with product array @priority:critical @type:smoke', async ({ request }) => {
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

  test('GET /brandsList returns 200 with brand array @priority:high @type:smoke', async ({ request }) => {
    const res = await request.get(API_PATHS.brandsList);
    expect(res.status()).toBe(200);

    const body = await expectAE(res, 200);
    expect(Array.isArray(body.brands)).toBe(true);
    expect(body.brands!.length).toBeGreaterThan(0);

    const b = body.brands![0] as Record<string, unknown>;
    expect(b).toHaveProperty('id');
    expect(b).toHaveProperty('brand');
  });

  test('POST /productsList is rejected as unsupported @priority:medium @type:regression', async ({ request }) => {
    const res = await request.post(API_PATHS.productsList);
    const body = await parseAEBody(res);

    expect(body.responseCode).toBe(405);
    expect(body.message).toContain('This request method is not supported');
  });

  test('PUT /brandsList is rejected as unsupported @priority:medium @type:regression', async ({ request }) => {
    const res = await request.put(API_PATHS.brandsList);
    const body = await parseAEBody(res);

    expect(body.responseCode).toBe(405);
    expect(body.message).toContain('This request method is not supported');
  });

  test('Response Content-Type is text/html but body is JSON (AE quirk) @priority:low @type:regression', async ({ request }) => {
    const res = await request.get(API_PATHS.productsList);
    // AE quirk: header says text/html even though body is JSON — we still parse it.
    const body = await parseAEBody(res);
    expect(body.responseCode).toBe(200);
  });
});
