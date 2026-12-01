import { ACCOUNTS, UI_URL, type Credentials } from './env';
import { TOKEN_KEY } from './helpers/api';
import { expect, newPassword, test } from './helpers/test';
import { cells, logIn, message, nav } from './helpers/ui';

const NAVIGATION = {
  ADMIN: ['Warehouse', 'Shuttle', 'Dashboard', 'Users'],
  AUDITOR: ['Warehouse', 'Shuttle', 'Dashboard'],
  TECHNICIAN: ['Warehouse', 'Shuttle'],
} as const;

for (const role of ['ADMIN', 'AUDITOR', 'TECHNICIAN'] as const) {
  test(`${role} logs in, lands on the map and sees only permitted navigation`, async ({ page }) => {
    await page.goto('/login');
    await logIn(page, ACCOUNTS[role]);

    await expect(page).toHaveURL(`${UI_URL}/`);
    await expect(cells(page)).toHaveCount(25);
    await expect(nav(page).getByRole('link')).toHaveText([...NAVIGATION[role]]);
    await expect(page.getByText(ACCOUNTS[role].username)).toBeVisible();
  });
}

test('every failed login shows the same generic error and stays on the login page', async ({
  page,
  admin,
  createUser,
}) => {
  const inactive = await createUser('TECHNICIAN');
  await admin.patch(`/api/users/${inactive.id}/`, { is_active: false });

  const attempts: Record<string, Credentials> = {
    'wrong password': { username: ACCOUNTS.ADMIN.username, password: newPassword() },
    'unknown user': { username: `nobody_${Date.now()}`, password: newPassword() },
    'inactive user': inactive,
  };
  for (const [name, credentials] of Object.entries(attempts)) {
    await test.step(name, async () => {
      await page.goto('/login');
      await logIn(page, credentials);
      await expect(page.getByRole('alert')).toHaveText('Incorrect username or password.');
      await expect(page).toHaveURL(`${UI_URL}/login`);
      expect(await page.evaluate((key) => localStorage.getItem(key), TOKEN_KEY)).toBeNull();
    });
  }
});

test('an empty login form shows a message at each input', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByLabel('Username')).toHaveAccessibleDescription('Enter your username.');
  await expect(page.getByLabel('Password')).toHaveAccessibleDescription('Enter your password.');
});

// The next two tests use their own users. Logging out deletes the user's token on the server,
// and the token of a demo account is shared by all other tests.

test('logout ends the session in the browser and on the server', async ({
  page,
  anonymous,
  createUser,
}) => {
  const user = await createUser('AUDITOR');
  await page.goto('/login');
  await logIn(page, user);
  await expect(cells(page)).toHaveCount(25);
  const token = await page.evaluate((key) => localStorage.getItem(key), TOKEN_KEY);

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(`${UI_URL}/login`);
  expect(await page.evaluate((key) => localStorage.getItem(key), TOKEN_KEY)).toBeNull();

  await page.goto('/');
  await expect(page).toHaveURL(`${UI_URL}/login`);

  // A new login would return the same token if the old one had not been deleted.
  expect(await anonymous.token(user)).not.toBe(token);
});

test('a deactivated user is sent to the login page while the app is open', async ({
  page,
  admin,
  createUser,
}) => {
  const user = await createUser('TECHNICIAN');
  await page.goto('/login');
  await logIn(page, user);
  await expect(cells(page)).toHaveCount(25);

  await admin.patch(`/api/users/${user.id}/`, { is_active: false });
  await expect(page).toHaveURL(`${UI_URL}/login`);
  await expect(message(page, 'Session ended')).toBeVisible();
});
