import type { Role } from '../src/api/types';

/** The first of the variables that is set. An empty one counts as not set. */
function read(...names: string[]): string {
  for (const name of names) {
    const value = process.env[name]?.trim();
    if (value) return value;
  }
  throw new Error(`Set the environment variable ${names.join(' or ')} before running the tests.`);
}

const withoutSlash = (url: string) => url.replace(/\/+$/, '');

export const UI_URL = withoutSlash(read('UI_BASE_URL', 'BASE_URL'));
export const API_URL = withoutSlash(read('API_BASE_URL'));

export interface Credentials {
  username: string;
  password: string;
}

/** Must be the accounts that the API's seed_demo command created. */
export const ACCOUNTS: Record<Role, Credentials> = {
  ADMIN: {
    username: read('EVAL_ADMIN_USERNAME'),
    password: read('EVAL_ADMIN_PASSWORD'),
  },
  AUDITOR: {
    username: read('EVAL_AUDITOR_USERNAME'),
    password: read('EVAL_AUDITOR_PASSWORD'),
  },
  TECHNICIAN: {
    username: read('EVAL_TECHNICIAN_USERNAME'),
    password: read('EVAL_TECHNICIAN_PASSWORD'),
  },
};

export const ROLES: Role[] = ['ADMIN', 'AUDITOR', 'TECHNICIAN'];
