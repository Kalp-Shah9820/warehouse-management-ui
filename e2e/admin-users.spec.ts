import type { User } from '../src/api/types';
import { ACCOUNTS, UI_URL } from './env';
import { authFile, errorCode } from './helpers/api';
import { expect, newPassword, test } from './helpers/test';
import { cells, logIn, message } from './helpers/ui';

test.use({ storageState: authFile('ADMIN') });

/** Users created through the app, so that they are deactivated even if the test fails. */
let createdNames: string[] = [];

test.beforeEach(() => {
  createdNames = [];
});

test.afterEach(async ({ admin }) => {
  for (const user of await admin.users()) {
    if (createdNames.includes(user.username) && user.is_active) {
      await admin.patch(`/api/users/${user.id}/`, { is_active: false });
    }
  }
});

test('creates a user who can log in, then deactivates them', async ({ page, browser, anonymous }) => {
  const user = { username: `e2e_tech_${Date.now()}`, password: newPassword() };
  createdNames.push(user.username);

  await page.goto('/users');
  await page.getByRole('button', { name: 'Create user' }).click();
  const dialog = page.getByRole('dialog', { name: 'Create user' });
  await dialog.getByLabel('Username').fill(user.username);
  await dialog.getByLabel('Password').fill(user.password);
  await dialog.getByLabel('Role').selectOption('TECHNICIAN');
  await dialog.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(message(page, `User ${user.username} created.`)).toBeVisible();

  const row = page.getByRole('row').filter({ hasText: user.username });
  await expect(row).toContainText('Technician');
  await expect(row).toContainText('Active');

  // A separate browser for the new user. The empty state overrides the admin's of this file.
  const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const theirs = await context.newPage();

  await test.step('the new user logs in as a technician', async () => {
    await theirs.goto('/login');
    await logIn(theirs, user);
    await expect(cells(theirs)).toHaveCount(25);
    await expect(theirs.getByRole('button', { name: 'Load pallet' })).toBeVisible();
  });

  await test.step('the admin deactivates them', async () => {
    await page.getByRole('button', { name: `Deactivate ${user.username}` }).click();
    const confirm = page.getByRole('dialog', { name: 'Deactivate user?' });
    await expect(confirm).toContainText(user.username);
    await confirm.getByRole('button', { name: 'Deactivate' }).click();
    await expect(message(page, `User ${user.username} deactivated.`)).toBeVisible();
    await expect(row).toContainText('Inactive');
  });

  await test.step('their session ends and logging in fails', async () => {
    await expect(theirs).toHaveURL(`${UI_URL}/login`);
    await logIn(theirs, user);
    await expect(message(theirs, 'Incorrect username or password.')).toBeVisible();
    expect((await anonymous.login(user)).status()).toBe(400);
  });
  await context.close();
});

test('changes a role, which applies at once', async ({ page, admin, createUser }) => {
  const user = await createUser('TECHNICIAN');
  await page.goto('/users');
  await page.getByRole('button', { name: `Change role ${user.username}` }).click();
  const dialog = page.getByRole('dialog', { name: 'Change role' });
  await expect(dialog.getByLabel('Role')).toHaveValue('TECHNICIAN');
  // The admin role cannot be given to anyone.
  await expect(dialog.getByRole('option')).toHaveText(['Choose a role', 'Auditor', 'Technician']);
  await dialog.getByLabel('Role').selectOption('AUDITOR');
  await dialog.getByRole('button', { name: 'Change role' }).click();
  await expect(message(page, `${user.username} is now Auditor.`)).toBeVisible();
  const changed = (await admin.users()).find(({ id }) => id === user.id);
  expect(changed?.role).toBe('AUDITOR');
});

test('resets a password, which replaces the old one', async ({ page, anonymous, createUser }) => {
  const user = await createUser('AUDITOR');
  const password = newPassword();
  await page.goto('/users');
  await page.getByRole('button', { name: `Reset password ${user.username}` }).click();
  const dialog = page.getByRole('dialog', { name: 'Reset password' });

  await test.step('a weak one is refused, by the form and by the API', async () => {
    await dialog.getByLabel('New password').fill('short');
    await dialog.getByRole('button', { name: 'Set password' }).click();
    await expect(dialog).toContainText('Use at least 12 characters.');
    await dialog.getByLabel('New password').fill('123456789qwerty');
    await dialog.getByRole('button', { name: 'Set password' }).click();
    await expect(dialog).toContainText('This password is too common.');
  });

  await dialog.getByLabel('New password').fill(password);
  await dialog.getByRole('button', { name: 'Set password' }).click();
  await expect(message(page, `Password of ${user.username} changed.`)).toBeVisible();
  expect((await anonymous.login(user)).status()).toBe(400);
  expect((await anonymous.login({ ...user, password })).status()).toBe(200);
});

test('a taken username is refused, ignoring case', async ({ page }) => {
  await page.goto('/users');
  await page.getByRole('button', { name: 'Create user' }).click();
  const dialog = page.getByRole('dialog', { name: 'Create user' });
  await dialog.getByLabel('Username').fill(ACCOUNTS.AUDITOR.username.toUpperCase());
  await dialog.getByLabel('Password').fill(newPassword());
  await dialog.getByLabel('Role').selectOption('AUDITOR');
  await dialog.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(dialog.getByLabel('Username')).toHaveAccessibleDescription(/already exists/);
});

test('admins cannot lock themselves out', async ({ page, admin }) => {
  const { username } = ACCOUNTS.ADMIN;
  await page.goto('/users');
  const own = page.getByRole('row').filter({ hasText: '(you)' });
  await expect(own).toContainText(username, { ignoreCase: true });
  await expect(own.getByRole('button')).toHaveText(['Reset password']);

  const me = await admin.read<User>('/api/auth/me/');
  for (const change of [{ is_active: false }, { role: 'AUDITOR' }]) {
    const response = await admin.patch(`/api/users/${me.id}/`, change);
    expect(response.status()).toBe(400);
    expect(await errorCode(response)).toBe('SELF_LOCKOUT');
  }
});
