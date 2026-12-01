import { chromium, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { ACCOUNTS, API_URL, ROLES, UI_URL } from './env';
import { Api, authFile, storageState } from './helpers/api';

/** Runs once before all tests: signs in each role and saves its browser state. */
export default async function globalSetup() {
  mkdirSync('playwright/.auth', { recursive: true });

  const api = await Api.create();
  try {
    const health = await api.get('/health/').catch(() => null);
    if (!health?.ok()) throw new Error(`The API is not ready at ${API_URL}. Start it first.`);

    for (const role of ROLES) {
      const response = await api.login(ACCOUNTS[role]);
      if (!response.ok()) {
        // Never include the password or the request in this message.
        throw new Error(
          `Cannot log in as ${role} (${response.status()}). Run the API's seed_demo command with ` +
            'the same EVAL_* variables.',
        );
      }
      const { token } = (await response.json()) as { token: string };
      writeFileSync(authFile(role), JSON.stringify(storageState(token)));
    }
  } finally {
    await api.dispose();
  }

  // The development server compiles a page when it is first opened. Doing that here keeps it
  // out of the time limits of the tests.
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ storageState: authFile('ADMIN') });
    await page.goto(`${UI_URL}/dashboard`).catch(() => {
      throw new Error(`The app does not answer at ${UI_URL}. Start it first.`);
    });
    await expect(
      page.getByRole('table', { name: 'Occupancy history' }),
      'The app cannot reach the API. Check VITE_API_BASE_URL and CORS_ALLOWED_ORIGINS.',
    ).toBeVisible({ timeout: 60_000 });
  } finally {
    await browser.close();
  }
}
