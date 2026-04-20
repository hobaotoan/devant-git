/**
 * Shared test-data helpers for the AutomationExercise suite.
 * Generates unique users so tests never collide on duplicate emails.
 */

export type NewUser = {
  name: string;
  email: string;
  password: string;
  title: 'Mr' | 'Mrs';
  birth_date: string;
  birth_month: string;
  birth_year: string;
  firstname: string;
  lastname: string;
  company: string;
  address1: string;
  address2: string;
  country: string;
  zipcode: string;
  state: string;
  city: string;
  mobile_number: string;
};

export function uniqueEmail(prefix = 'otis'): string {
  const ts = Date.now();
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${ts}_${rand}@example.com`;
}

export function buildUser(overrides: Partial<NewUser> = {}): NewUser {
  const email = overrides.email ?? uniqueEmail();
  return {
    name: 'Otis Tester',
    email,
    password: 'Otis@Test1234',
    title: 'Mr',
    birth_date: '10',
    birth_month: '5',
    birth_year: '1995',
    firstname: 'Otis',
    lastname: 'Tester',
    company: 'Devant QA',
    address1: '123 Automation Ave',
    address2: 'Suite 10',
    country: 'United States',
    zipcode: '10001',
    state: 'NY',
    city: 'New York',
    mobile_number: '+15550001234',
    ...overrides,
  };
}
