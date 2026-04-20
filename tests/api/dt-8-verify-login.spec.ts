/**
 * DT-8 — Verify login API (valid, invalid, missing params, unsupported method)
 * Covers ACs 1-5. A throwaway account is created in beforeAll so this file is
 * self-contained and doesn't rely on env-seeded credentials.
 */
import { test, expect } from '@playwright/test';
import { API_PATHS, expectAE, parseAEBody } from '../helpers/api';
import { buildUser, type NewUser } from '../helpers/user';

let seeded: NewUser;

test.beforeAll(async ({ request }) => {
  seeded = buildUser();
  const res = await request.post(API_PATHS.createAccount, {
    form: seeded as unknown as Record<string, string>,
  });
  await expectAE(res, 201, 'User created');
});

test.afterAll(async ({ request }) => {
  await request.delete(API_PATHS.deleteAccount, {
    form: { email: seeded.email, password: seeded.password },
  });
});

test.describe('DT-8 Verify Login API', () => {
  test('valid email + password → 200 "User exists!" @priority:critical @type:smoke', async ({ request }) => {
    const res = await request.post(API_PATHS.verifyLogin, {
      form: { email: seeded.email, password: seeded.password },
    });
    await expectAE(res, 200, 'User exists');
  });

  test('invalid email/password → 404 "User not found!" @priority:high @type:functional', async ({ request }) => {
    const res = await request.post(API_PATHS.verifyLogin, {
      form: { email: 'nope-' + Date.now() + '@example.com', password: 'WrongPass!' },
    });
    await expectAE(res, 404, 'User not found');
  });

  test('missing email param → 400 @priority:high @type:regression', async ({ request }) => {
    const res = await request.post(API_PATHS.verifyLogin, {
      form: { password: 'whatever' },
    });
    const body = await parseAEBody(res);
    expect(body.responseCode).toBe(400);
    expect(body.message).toContain('email or password parameter is missing');
  });

  test('DELETE /verifyLogin → 405 unsupported @priority:medium @type:regression', async ({ request }) => {
    const res = await request.delete(API_PATHS.verifyLogin);
    const body = await parseAEBody(res);
    expect(body.responseCode).toBe(405);
    expect(body.message).toContain('This request method is not supported');
  });

  test('response body is consistent JSON shape across scenarios @priority:low @type:regression', async ({ request }) => {
    const valid = await parseAEBody(
      await request.post(API_PATHS.verifyLogin, { form: { email: seeded.email, password: seeded.password } }),
    );
    const invalid = await parseAEBody(
      await request.post(API_PATHS.verifyLogin, { form: { email: 'x@x.test', password: 'nope' } }),
    );
    const missing = await parseAEBody(
      await request.post(API_PATHS.verifyLogin, { form: { email: seeded.email } }),
    );

    for (const b of [valid, invalid, missing]) {
      expect(b).toHaveProperty('responseCode');
      expect(b).toHaveProperty('message');
      expect(typeof b.responseCode).toBe('number');
      expect(typeof b.message).toBe('string');
    }
  });
});
