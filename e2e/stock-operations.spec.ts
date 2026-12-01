import { authFile, errorCode, newPallet } from './helpers/api';
import { expect, test } from './helpers/test';
import {
  cell,
  cells,
  confirmUnload,
  details,
  fillLoadDialog,
  loadDialog,
  message,
  openLoadDialog,
  openUnloadDialog,
  submitLoad,
  unloadDialog,
} from './helpers/ui';

test.describe('technician', () => {
  test.use({ storageState: authFile('TECHNICIAN') });

  test('loads a pallet through the dialog', async ({ page, technician }) => {
    const pallet = newPallet(await technician.freeCode());
    await page.goto('/');
    await expect(cell(page, pallet.location_code)).toHaveAttribute('data-state', 'free');

    await openLoadDialog(page);
    await fillLoadDialog(page, pallet);
    await submitLoad(page);

    await expect(
      message(page, `Pallet ${pallet.pallet_number} loaded at ${pallet.location_code}.`),
    ).toBeVisible();
    await expect(loadDialog(page)).toBeHidden();
    await expect(cell(page, pallet.location_code)).toHaveAttribute('data-state', 'occupied');
    await expect(cell(page, pallet.location_code)).toContainText(pallet.pallet_number);

    const stored = (await technician.location(pallet.location_code)).pallet;
    expect(stored).toMatchObject({
      pallet_number: pallet.pallet_number,
      barcode: pallet.barcode,
      product_name: pallet.product_name,
      quantity: pallet.quantity,
      status: 'STORED',
    });
  });

  test('"Load here" fills in the destination, and only free locations are offered', async ({
    page,
    technician,
  }) => {
    const occupied = await technician.loadNew();
    const code = await technician.freeCode();
    await page.goto('/');
    await expect(cell(page, occupied.location!)).toHaveAttribute('data-state', 'occupied');
    await cell(page, code).click();
    await details(page).getByRole('button', { name: 'Load here' }).click();

    const destination = loadDialog(page).getByLabel('Destination');
    await expect(destination).toHaveValue(code);
    const offered = await destination.getByRole('option').allTextContents();
    expect(offered).toContain(code);
    expect(offered).not.toContain(occupied.location);
    expect(offered).not.toContain('A1');
  });

  test('unloads a pallet after confirming', async ({ page, technician }) => {
    const pallet = await technician.loadNew();
    const code = pallet.location!;
    await page.goto('/');

    const dialog = await openUnloadDialog(page, code);
    await expect(dialog).toContainText(pallet.pallet_number);
    await expect(dialog).toContainText(`location ${code}`);

    await test.step('Cancel changes nothing', async () => {
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog).toBeHidden();
      expect((await technician.location(code)).pallet?.id).toBe(pallet.id);
    });

    await openUnloadDialog(page, code);
    await confirmUnload(page);
    await expect(
      message(page, `Pallet ${pallet.pallet_number} unloaded from ${code}.`),
    ).toBeVisible();
    await expect(cell(page, code)).toHaveAttribute('data-state', 'free');
    expect(await technician.stored(pallet.pallet_number)).toEqual([]);
  });

  test('a pallet number already in stock is refused at its input', async ({ page, technician }) => {
    const existing = await technician.loadNew();
    const code = await technician.freeCode();
    await page.goto('/');
    await openLoadDialog(page);
    await fillLoadDialog(page, { ...newPallet(code), pallet_number: existing.pallet_number });
    await submitLoad(page);

    const input = loadDialog(page).getByLabel('Pallet number');
    await expect(input).toHaveAccessibleDescription(
      'A pallet with this number is already in stock.',
    );
    await expect(input).toBeFocused();
    // What was typed is kept, so only this has to be corrected.
    await expect(loadDialog(page).getByLabel('Quantity')).toHaveValue('25');

    expect((await technician.location(code)).pallet).toBeNull();
    await expect(cell(page, code)).toHaveAttribute('data-state', 'free');
  });

  test('a barcode already in stock is refused at its input', async ({ page, technician }) => {
    const existing = await technician.loadNew();
    await page.goto('/');
    await openLoadDialog(page);
    const pallet = newPallet(await technician.freeCode());
    await fillLoadDialog(page, { ...pallet, barcode: existing.barcode });
    await submitLoad(page);
    await expect(loadDialog(page).getByLabel('Barcode')).toHaveAccessibleDescription(
      'A pallet with this barcode is already in stock.',
    );
    expect(await technician.stored(pallet.pallet_number)).toEqual([]);
  });

  test('wrong input is shown at each field and nothing is sent', async ({ page, technician }) => {
    const pallet = newPallet(await technician.freeCode());
    let requests = 0;
    page.on('request', (request) => {
      if (request.url().endsWith('/api/operations/load/')) requests += 1;
    });
    await page.goto('/');
    await openLoadDialog(page);

    await fillLoadDialog(page, { ...pallet, quantity: 0, barcode: '' });
    await submitLoad(page);
    await expect(loadDialog(page).getByLabel('Quantity')).toHaveAccessibleDescription(
      'Enter a whole number from 1 to 100000.',
    );
    await expect(loadDialog(page).getByLabel('Barcode')).toHaveAccessibleDescription(
      'Use 4 to 64 letters or digits.',
    );

    await fillLoadDialog(page, { ...pallet, pallet_number: 'A_1', product_name: '  ' });
    await submitLoad(page);
    await expect(loadDialog(page).getByLabel('Pallet number')).toHaveAccessibleDescription(
      'Use 3 to 32 letters, digits or hyphens.',
    );
    await expect(loadDialog(page).getByLabel('Product name')).toHaveAccessibleDescription(
      'Enter the product name.',
    );
    expect(requests).toBe(0);
  });

  test('a destination taken by someone else is refused and stays chosen', async ({
    page,
    admin,
    technician,
  }) => {
    const pallet = newPallet(await technician.freeCode());
    await page.goto('/');
    await openLoadDialog(page);
    await fillLoadDialog(page, pallet);

    const other = await admin.loadNew(pallet.location_code);
    const destination = loadDialog(page).getByLabel('Destination');
    await expect(
      destination.getByRole('option', { name: `${pallet.location_code} (no longer free)` }),
    ).toBeAttached();
    await expect(destination).toHaveValue(pallet.location_code);

    await submitLoad(page);
    await expect(destination).toHaveAccessibleDescription(
      'This location already holds a pallet.',
    );
    expect((await technician.location(pallet.location_code)).pallet?.id).toBe(other.id);
  });

  test('a pallet swapped while the confirmation is open is not removed', async ({
    page,
    admin,
    technician,
  }) => {
    const shown = await technician.loadNew();
    const code = shown.location!;
    await page.goto('/');
    await openUnloadDialog(page, code);

    await admin.unload({ location_code: code, pallet_number: shown.pallet_number });
    const swapped = await admin.loadNew(code);
    await confirmUnload(page);

    await expect(unloadDialog(page).getByRole('alert')).toHaveText(
      'This location now holds a different pallet.',
    );
    expect((await technician.location(code)).pallet?.id).toBe(swapped.id);
  });

  test('a double click sends one request', async ({ page, technician }) => {
    const pallet = await technician.loadNew();
    let requests = 0;
    page.on('request', (request) => {
      if (request.url().endsWith('/unload/') && request.method() === 'POST') requests += 1;
    });
    await page.goto('/');
    await openUnloadDialog(page, pallet.location!);
    await unloadDialog(page).getByRole('button', { name: 'Unload', exact: true }).dblclick();
    await expect(message(page, 'unloaded from')).toBeVisible();
    expect(requests).toBe(1);
  });

  test('a lost answer is reported as unknown, and trying again cannot store it twice', async ({
    page,
    technician,
  }) => {
    const pallet = newPallet(await technician.freeCode());
    await page.goto('/');
    await openLoadDialog(page);
    await fillLoadDialog(page, pallet);

    // The API stores the pallet, but its answer never reaches the browser.
    await page.route('**/api/operations/load/', async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      await route.fetch();
      await route.abort();
    });
    await submitLoad(page);
    await expect(loadDialog(page).getByRole('alert')).toContainText(
      'may or may not have been loaded',
    );

    await page.unroute('**/api/operations/load/');
    await submitLoad(page);
    await expect(loadDialog(page).getByLabel('Destination')).toHaveAccessibleDescription(
      'This location already holds a pallet.',
    );
    expect(await technician.stored(pallet.pallet_number)).toHaveLength(1);
  });
});

test('an admin can also load', async ({ browser, technician }) => {
  const context = await browser.newContext({ storageState: authFile('ADMIN') });
  const page = await context.newPage();
  const pallet = newPallet(await technician.freeCode());
  await page.goto('/');
  await expect(cells(page)).toHaveCount(25);
  await openLoadDialog(page);
  await fillLoadDialog(page, pallet);
  await submitLoad(page);
  await expect(message(page, `loaded at ${pallet.location_code}.`)).toBeVisible();
  expect((await technician.location(pallet.location_code)).pallet?.pallet_number).toBe(
    pallet.pallet_number,
  );
  await context.close();
});

test.describe('API', () => {
  test('refuses a load to an occupied location', async ({ technician }) => {
    const pallet = await technician.loadNew();
    const response = await technician.load(newPallet(pallet.location!));
    expect(response.status()).toBe(409);
    expect(await errorCode(response)).toBe('LOCATION_OCCUPIED');
    expect((await technician.location(pallet.location!)).pallet?.id).toBe(pallet.id);
  });

  test('refuses the transfer point for loading and unloading', async ({ technician }) => {
    const load = await technician.load(newPallet('A1'));
    expect(load.status()).toBe(400);
    expect(await errorCode(load)).toBe('TRANSFER_POINT');
    const unload = await technician.unload({ location_code: 'A1', pallet_number: 'ANY-1' });
    expect(unload.status()).toBe(400);
    expect(await errorCode(unload)).toBe('TRANSFER_POINT');
  });

  test('lets only one of several simultaneous loads into a location', async ({ technician }) => {
    const code = await technician.freeCode();
    const responses = await Promise.all(
      Array.from({ length: 5 }, () => technician.load(newPallet(code))),
    );
    expect(responses.map((response) => response.status()).sort()).toEqual([
      201, 409, 409, 409, 409,
    ]);
  });

  test('allows a pallet number again after it was unloaded', async ({ technician }) => {
    const first = await technician.loadNew();
    const { location, pallet_number, barcode } = first;
    await technician.unload({ location_code: location!, pallet_number });
    const again = await technician.load({ ...newPallet(location!), pallet_number, barcode });
    expect(again.status()).toBe(201);
  });
});
