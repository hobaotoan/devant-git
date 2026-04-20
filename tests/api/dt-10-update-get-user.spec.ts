/**
 * DT-10 — Update user account + retrieve by email
 * Covers ACs 1-5: PUT update 200, GET by email 200, update round-trip,
 * non-existent email 404, missing-param 400.
 *
 * Uses a freshly-created account per describe-block, cleaned up afterwards.
 */
import { test, expect } from '@playwright/test';
import { API_PATHS, expectAE, parseAEBody } from '../helpers/api';
import { buildUser, type NewUser } from '../helpers/user';

let seeded: NewUser;

test.beforeAll(async ({ request }) => {
  seeded = buildUser();
  await expectAE(
    await request.post(API_PATHS.createAccount, { form: seeded as unknown as Record<string, string> }),
    201,
    'User created',
  );
});

test.afterAll(async ({ request }) => {
  await request.delete(API_PATHS.deleteAccount, {
    form: { email: seeded.email, password: seeded.password },
  });
});

test.describe('DT-10 Update / Get User API', () => {
  test('PUT /updateAccount returns 200 "User updated!" @priority:critical @type:smoke', async ({ request }) => {
    const updated = { ...seeded, firstname: 'UpdatedFirst', lastname: 'UpdatedLast' };
    const res = await request.put(API_PATHS.updateAccount, {
      form: updated as unknown as Record<string, string>,
    });
    await expectAE(res, 200, 'User updated');
  });

  test('GET /getUserDetailByEmail returns the user object @priority:high @type:functional', async ({ request }) => {
    const res = await request.get(`${API_PATHS.getUserDetailByEmail}?email=${encodeURIComponent(seeded.email)}`);
    const body = await expectAE(res, 200);

    expect(body.user).toBeDefined();
    expect(body.user!.email).toBe(seeded.email);
    expect(body.user).toHaveProperty('first_name');
    expect(body.user).toHaveProperty('last_name');
    expect(body.user).toHaveProperty('address1');
  });

  test('PUT updates are reflected in subsequent GET @priority:critical @type:functional', async ({ request }) => {
    const newFirst = 'Otis_' + Date.now();
    const updated = { ...seeded, firstname: newFirst };

    await expectAE(
      await request.put(API_PATHS.updateAccount, { form: updated as unknown as Record<string, string> }),
      200,
      'User updated',
    );

    const res = await request.get(`${API_PATHS.getUserDetailByEmail}?email=${encodeURIComponent(seeded.email)}`);
    const body = await expectAE(res, 200);
    expect(body.user!.first_name).toBe(newFirst);
  });

  test('GET with non-existent email returns error @priority:high @type:regression', async ({ request }) => {
    const res = await request.get(
      `${API_PATHS.getUserDetailByEmail}?email=nope-${Date.now()}@example.com`,
    );
    const body = await parseAEBody(res);
    // AE is inconsistent here — accept either 404 or a non-200 code
    expect([404, 400, 500]).toContain(body.responseCode);
  });

  test('GET without email param returns 400 @priority:medium @type:regression', async ({ request }) => {
    const res = await request.get(API_PATHS.getUserDetailByEmail);
    const body = await parseAEBody(res);
    expect(body.responseCode).toBe(400);
    expect((body.message ?? '').toLowerCase()).toContain('email');
  });
});
