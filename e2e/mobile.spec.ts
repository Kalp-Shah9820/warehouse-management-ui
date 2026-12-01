import type { Page } from '@playwright/test';
import { authFile, newPallet } from './helpers/api';
import { expect, test } from './helpers/test';
import { cell, cells, fillLoadDialog, loadDialog, message, submitLoad } from './helpers/ui';

test.use({ viewport: { width: 390, height: 844 }, storageState: authFile('ADMIN') });

const sidewaysScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('the map fits, and the details open as a drawer', async ({ page, technician }) => {
  const pallet = await technician.loadNew();
  await page.goto('/');
  await expect(cells(page)).toHaveCount(25);
  expect(await sidewaysScroll(page)).toBe(0);

  await cell(page, pallet.location!).click();
  const drawer = page.getByRole('dialog', { name: 'Location details' });
  await expect(drawer).toContainText(pallet.pallet_number);
  await drawer.getByRole('button', { name: 'Close details' }).click();
  await expect(drawer).toBeHidden();
});

test('a pallet can be loaded', async ({ page, technician }) => {
  const pallet = newPallet(await technician.freeCode());
  await page.goto('/');
  await cell(page, pallet.location_code).click();
  await page.getByRole('button', { name: 'Load here' }).click();
  await fillLoadDialog(page, pallet);
  await expect(loadDialog(page).getByRole('button', { name: 'Load', exact: true })).toBeInViewport();
  await submitLoad(page);
  await expect(message(page, `loaded at ${pallet.location_code}.`)).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

for (const path of ['/shuttle', '/dashboard', '/users']) {
  test(`${path} does not scroll sideways and can be reached from the menu`, async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open navigation' }).click();
    const link = page.getByRole('link').and(page.locator(`[href="${path}"]`));
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByText(/^Last updated|^Username$/).first()).toBeVisible();
    expect(await sidewaysScroll(page)).toBe(0);
  });
}
