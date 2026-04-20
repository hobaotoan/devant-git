/**
 * AutomationExercise API quirk: endpoints return a JSON body with a nested
 * `responseCode` field AND always return HTTP 200. Our assertions check the
 * nested code, not the HTTP status.
 *
 * Docs: https://automationexercise.com/api_list
 */

import { APIResponse, expect } from '@playwright/test';

export const API_PATHS = {
  productsList: '/api/productsList',
  brandsList: '/api/brandsList',
  searchProduct: '/api/searchProduct',
  verifyLogin: '/api/verifyLogin',
  createAccount: '/api/createAccount',
  deleteAccount: '/api/deleteAccount',
  updateAccount: '/api/updateAccount',
  getUserDetailByEmail: '/api/getUserDetailByEmail',
} as const;

/** Parse the AutomationExercise response body (always JSON-in-text). */
export async function parseAEBody(res: APIResponse): Promise<{
  responseCode: number;
  message?: string;
  products?: unknown[];
  brands?: unknown[];
  user?: Record<string, unknown>;
  raw: string;
}> {
  const raw = await res.text();
  try {
    const parsed = JSON.parse(raw);
    return { ...parsed, raw };
  } catch {
    throw new Error(`Could not parse AE body as JSON: ${raw.slice(0, 200)}`);
  }
}

/** Assert the AE-style response code and optional message substring. */
export async function expectAE(
  res: APIResponse,
  expectedCode: number,
  messageContains?: string,
): Promise<ReturnType<typeof parseAEBody> extends Promise<infer T> ? T : never> {
  const body = await parseAEBody(res);
  expect(body.responseCode, `expected responseCode ${expectedCode}, got body: ${body.raw}`).toBe(expectedCode);
  if (messageContains) {
    expect(body.message ?? '').toContain(messageContains);
  }
  return body;
}
