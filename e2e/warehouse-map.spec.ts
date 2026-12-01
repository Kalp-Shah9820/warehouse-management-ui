import { authFile } from './helpers/api';
import { expect, test } from './helpers/test';
import { cell, cells, details } from './helpers/ui';

// The read-only role is enough for everything here.
test.use({ storageState: authFile('AUDITOR') });

test('shows 25 cells in grid order, the transfer point and a legend', async ({ page }) => {
  await page.goto('/');
  await expect(cells(page)).toHaveCount(25);

  // Row 1 on top, columns A to E from left to right.
  const codes = [1, 2, 3, 4, 5].flatMap((row) => ['A', 'B', 'C', 'D', 'E'].map((c) => c + row));
  for (const [index, code] of codes.entries()) {
    await expect(cells(page).nth(index)).toHaveAttribute('data-testid', `cell-${code}`);
  }

  await expect(cell(page, 'A1')).toHaveAttribute('data-state', 'transfer');
  await expect(cell(page, 'A1')).toContainText('Transfer point');

  const legend = page.getByRole('list', { name: 'Legend' });
  await expect(legend.getByRole('listitem')).toHaveText([
    /^Free \(\d+\)$/,
    /^Occupied \(\d+\)$/,
    'Transfer point (1)',
  ]);
});

test('every cell shows the state and pallet that the API reports', async ({
  page,
  auditor,
  technician,
}) => {
  // At least one occupied and one free cell, whatever the warehouse looked like before.
  const pallet = await technician.loadNew();
  await page.goto('/');
  await expect(cells(page)).toHaveCount(25);

  const locations = await auditor.locations();
  expect(locations).toHaveLength(25);
  expect(locations.map((location) => location.pallet?.id)).toContain(pallet.id);

  for (const location of locations) {
    await test.step(location.code, async () => {
      const state =
        location.kind === 'TRANSFER' ? 'transfer' : location.pallet ? 'occupied' : 'free';
      const label = { transfer: 'Transfer point', occupied: 'Occupied', free: 'Free' }[state];
      const here = cell(page, location.code);

      await expect(here).toHaveAttribute('data-state', state);
      await expect(here.getByText(label, { exact: true })).toBeVisible();
      if (location.pallet) await expect(here).toContainText(location.pallet.pallet_number);
      // What a screen reader says, so that nothing depends on the colour.
      const spoken = [location.code, label.toLowerCase()];
      if (location.pallet) spoken.push(`pallet ${location.pallet.pallet_number}`);
      await expect(here).toHaveAccessibleName(spoken.join(', '));
    });
  }
});

test('free and occupied cells differ in colour', async ({ page, technician }) => {
  const pallet = await technician.loadNew();
  const free = await technician.freeCode();
  await page.goto('/');
  await expect(cell(page, pallet.location!)).toHaveCSS('background-color', 'rgb(253, 236, 234)');
  await expect(cell(page, free)).toHaveCSS('background-color', 'rgb(230, 244, 234)');
});

test('selecting an occupied cell shows the pallet of the API', async ({ page, technician }) => {
  const pallet = await technician.loadNew();
  await page.goto('/');
  await cell(page, pallet.location!).click();

  await expect(details(page)).toContainText(`Location ${pallet.location}`);
  for (const [label, value] of [
    ['Pallet number', pallet.pallet_number],
    ['Barcode', pallet.barcode],
    ['Product', pallet.product_name],
    ['Quantity', String(pallet.quantity)],
    ['Loaded by', pallet.loaded_by],
  ] as const) {
    const term = details(page).getByRole('term').filter({ hasText: new RegExp(`^${label}$`) });
    await expect(term.locator('xpath=following-sibling::dd')).toHaveText(value);
  }
});

test('keeps the last known map and recovers when the API cannot be reached', async ({ page }) => {
  await page.goto('/');
  await expect(cells(page)).toHaveCount(25);

  await page.route('**/api/locations/', (route) => route.abort());
  await expect(page.getByText('Cannot refresh. Showing the data from')).toBeVisible({
    timeout: 20_000,
  });
  await expect(cells(page)).toHaveCount(25);

  await page.unroute('**/api/locations/');
  await expect(page.getByText(/^Last updated/)).toBeVisible({ timeout: 20_000 });
});
