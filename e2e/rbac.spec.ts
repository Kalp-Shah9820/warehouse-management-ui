import { authFile, errorCode, newPallet } from './helpers/api';
import { expect, test } from './helpers/test';
import { cell, cells, details, nav } from './helpers/ui';

test.describe('auditor', () => {
  test.use({ storageState: authFile('AUDITOR') });

  test('sees no load or unload buttons and no users page', async ({ page, technician }) => {
    const occupied = await technician.loadNew();
    const free = await technician.freeCode();
    await page.goto('/');
    await expect(cells(page)).toHaveCount(25);
    await expect(page.getByRole('button', { name: 'Load pallet' })).toBeHidden();

    await cell(page, occupied.location!).click();
    await expect(details(page)).toContainText(occupied.pallet_number);
    await expect(details(page).getByRole('button')).toHaveCount(0);

    await cell(page, free).click();
    await expect(details(page)).toContainText('This location can store one pallet.');
    await expect(details(page).getByRole('button')).toHaveCount(0);

    await expect(nav(page).getByRole('link', { name: 'Users' })).toBeHidden();
    await page.goto('/users');
    await expect(page.getByRole('heading', { name: 'Forbidden' })).toBeVisible();
  });

  test('is refused by the API when changing stock or reading users', async ({
    auditor,
    technician,
  }) => {
    const pallet = await technician.loadNew();
    const load = await auditor.load(newPallet(await technician.freeCode()));
    expect(load.status()).toBe(403);
    expect(await errorCode(load)).toBe('PERMISSION_DENIED');

    const unload = await auditor.unload({
      location_code: pallet.location!,
      pallet_number: pallet.pallet_number,
    });
    expect(unload.status()).toBe(403);
    expect((await technician.location(pallet.location!)).pallet?.id).toBe(pallet.id);

    expect((await auditor.get('/api/users/')).status()).toBe(403);
  });
});

test.describe('technician', () => {
  test.use({ storageState: authFile('TECHNICIAN') });

  for (const path of ['/dashboard', '/users']) {
    test(`sees Forbidden on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: 'Forbidden' })).toBeVisible();
      await expect(page.getByRole('table')).toHaveCount(0);
    });
  }

  test('is refused by the API for the dashboard, movements and users', async ({ technician }) => {
    for (const path of ['/api/dashboard/summary/', '/api/movements/', '/api/users/']) {
      expect((await technician.get(path)).status(), path).toBe(403);
    }
  });
});

test('only an admin may change users', async ({ auditor, technician, createUser }) => {
  const user = await createUser('AUDITOR');
  for (const api of [auditor, technician]) {
    const created = await api.post('/api/users/', { username: 'x', password: 'x', role: 'AUDITOR' });
    expect(created.status()).toBe(403);
    const patched = await api.patch(`/api/users/${user.id}/`, { role: 'TECHNICIAN' });
    expect(patched.status()).toBe(403);
    const password = await api.post(`/api/users/${user.id}/set-password/`, { password: 'x' });
    expect(password.status()).toBe(403);
  }
});

test('nothing is readable without a token', async ({ anonymous }) => {
  for (const path of [
    '/api/auth/me/',
    '/api/locations/',
    '/api/locations/B2/',
    '/api/pallets/',
    '/api/shuttle/',
    '/api/dashboard/summary/',
    '/api/movements/',
    '/api/users/',
  ]) {
    expect((await anonymous.get(path)).status(), path).toBe(401);
  }
  expect((await anonymous.load(newPallet('B2'))).status()).toBe(401);
  expect((await anonymous.get('/health/')).status()).toBe(200);
});
