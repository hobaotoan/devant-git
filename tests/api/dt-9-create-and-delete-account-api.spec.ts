/**
 * DT-9 — Create and delete a user account via API
 * Covers ACs 1-4: create 201, duplicate rejection, delete 200, and
 * the chained "deleted account can no longer log in" verification.
 */
import { test, expect } from '@playwright/test';
import { API_PATHS, expectAE, parseAEBody } from '../helpers/api';
import { buildUser } from '../helpers/user';

test.describe('DT-9 Create & Delete Account API', () => {
  test('Given a unique user payload, when /createAccount → /verifyLogin → /deleteAccount → /verifyLogin are chained, then responseCodes should be 201 → 200 → 200 → 404 in order @priority:critical @type:smoke', async ({ request }) => {
    const user = buildUser();

    // CREATE
    const create = await request.post(API_PATHS.createAccount, {
      form: user as unknown as Record<string, string>,
    });
    await expectAE(create, 201, 'User created');

    // VERIFY login works while account exists
    const login = await request.post(API_PATHS.verifyLogin, {
      form: { email: user.email, password: user.password },
    });
    await expectAE(login, 200, 'User exists');

    // DELETE
    const del = await request.delete(API_PATHS.deleteAccount, {
      form: { email: user.email, password: user.password },
    });
    await expectAE(del, 200, 'Account deleted');

    // VERIFY login now fails
    const loginAgain = await request.post(API_PATHS.verifyLogin, {
      form: { email: user.email, password: user.password },
    });
    await expectAE(loginAgain, 404, 'User not found');
  });

  test('Given an email already has an account, when /createAccount is called again with the same email, then a non-201 responseCode with an "exist" message should be returned @priority:high @type:functional', async ({ request }) => {
    const user = buildUser();

    // First create succeeds
    await expectAE(
      await request.post(API_PATHS.createAccount, { form: user as unknown as Record<string, string> }),
      201,
      'User created',
    );

    // Second create with same email — non-201
    const dup = await request.post(API_PATHS.createAccount, {
      form: user as unknown as Record<string, string>,
    });
    const body = await parseAEBody(dup);
    expect(body.responseCode).not.toBe(201);
    expect((body.message ?? '').toLowerCase()).toContain('exist');

    // Cleanup
    await request.delete(API_PATHS.deleteAccount, {
      form: { email: user.email, password: user.password },
    });
  });
});
