import type { DashboardSummary, Shuttle } from '../src/api/types';
import { ROLES } from './env';
import { authFile } from './helpers/api';
import { expect, test } from './helpers/test';

for (const role of ROLES) {
  test.describe(`shuttle as ${role}`, () => {
    test.use({ storageState: authFile(role) });

    test('shows the identifier, status and battery of the API', async ({ page, technician }) => {
      const shuttle = await technician.read<Shuttle>('/api/shuttle/');
      await page.goto('/shuttle');
      await expect(page.getByTestId('shuttle-identifier')).toHaveText(shuttle.identifier);
      await expect(page.getByTestId('shuttle-status')).toHaveText(shuttle.status, {
        ignoreCase: true,
      });
      await expect(page.getByTestId('shuttle-battery')).toHaveText(`${shuttle.battery_percent}%`);
    });
  });
}

test('an operation updates the shuttle', async ({ technician }) => {
  const { last_operation_at: before } = await technician.read<Shuttle>('/api/shuttle/');
  const pallet = await technician.loadNew();
  const { last_operation_at: after } = await technician.read<Shuttle>('/api/shuttle/');
  expect(after).toBe(pallet.loaded_at);
  expect(after).not.toBe(before);
});

test.describe('dashboard', () => {
  test.use({ storageState: authFile('AUDITOR') });

  const SUMMARY = '/api/dashboard/summary/';

  test('shows the current numbers of the API and follows a change', async ({
    page,
    auditor,
    technician,
  }) => {
    const check = async () => {
      const summary = await auditor.read<DashboardSummary>(SUMMARY);
      await expect(page.getByTestId('stat-occupied')).toHaveText(String(summary.occupied));
      await expect(page.getByTestId('stat-free')).toHaveText(String(summary.free));
      await expect(page.getByTestId('stat-capacity')).toHaveText('24');
      await expect(page.getByTestId('stat-utilisation')).toHaveText(`${summary.utilisation_pct}%`);
      return summary;
    };
    await page.goto('/dashboard');
    const before = await check();

    const pallet = await technician.loadNew();
    const after = await check();
    expect(after.occupied).toBe(before.occupied + 1);

    for (const name of ['Stock', 'Recent movements']) {
      const table = page.getByRole('table', { name });
      await expect(table.getByRole('cell', { name: pallet.pallet_number })).toBeVisible();
    }
  });

  test('shows 7 dated days that add up to 24 and equal the API', async ({ page, auditor }) => {
    await page.goto('/dashboard');
    const table = page.getByRole('table', { name: 'Occupancy history' });
    await expect(table).toBeVisible();

    const { history } = await auditor.read<DashboardSummary>(SUMMARY);
    expect(history).toHaveLength(7);
    const rows = table.locator('tbody').getByRole('row');
    await expect(rows).toHaveCount(7);

    for (const [index, day] of history.entries()) {
      const row = rows.nth(index);
      await expect(row.locator('time')).toHaveAttribute('datetime', day.date);
      const [occupied, free] = (await row.getByRole('cell').allTextContents()).slice(1, 3).map(Number);
      expect(occupied).toBe(day.occupied);
      expect(free).toBe(day.free);
      expect(occupied! + free!).toBe(24);
    }

    // Seven days in a row, the last one being today in UTC.
    const DAY_MS = 24 * 60 * 60 * 1000;
    const days = history.map((day) => Date.parse(day.date));
    for (let index = 1; index < days.length; index += 1) {
      expect(days[index]! - days[index - 1]!).toBe(DAY_MS);
    }
    expect(history[6]!.date).toBe(new Date().toISOString().slice(0, 10));
  });

  test('draws both series with a legend and labelled axes', async ({ page }) => {
    await page.goto('/dashboard');
    const chart = page.getByRole('group', { name: /^Chart of occupied and free locations/ });
    for (const text of ['Occupied', 'Free', 'Day (UTC)', 'Locations']) {
      await expect(chart.getByText(text, { exact: true }).first()).toBeVisible();
    }
    await expect(chart.locator('.recharts-bar')).toHaveCount(2);
    await expect(chart.locator('.recharts-bar-rectangle')).toHaveCount(14);
  });

  test('searches the stock', async ({ page, technician }) => {
    const pallet = await technician.loadNew();
    await page.goto('/dashboard');
    const rows = page.getByRole('table', { name: 'Stock' }).locator('tbody').getByRole('row');

    await page.getByLabel('Search stock').fill(pallet.barcode.toLowerCase());
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText(pallet.pallet_number);

    await page.getByLabel('Search stock').fill('nothing has this name');
    await expect(page.getByText('No pallet matches the search.')).toBeVisible();
  });
});
