import type { Page } from '@playwright/test';
import type { LoadRequest } from '../../src/api/types';
import type { Credentials } from '../env';

/** The parts of the app that several tests use, found the way a user would find them. */

export const cell = (page: Page, code: string) => page.getByTestId(`cell-${code}`);
export const cells = (page: Page) => page.getByTestId(/^cell-[A-E][1-5]$/);
export const details = (page: Page) => page.getByLabel('Location details');
export const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
export const loadDialog = (page: Page) => page.getByRole('dialog', { name: 'Load pallet' });
export const unloadDialog = (page: Page) => page.getByRole('dialog', { name: 'Unload pallet?' });
export const message = (page: Page, text: string) =>
  page.getByRole('alert').filter({ hasText: text });

export async function logIn(page: Page, { username, password }: Credentials) {
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
}

export async function openLoadDialog(page: Page) {
  await page.getByRole('button', { name: 'Load pallet' }).click();
  return loadDialog(page);
}

export async function fillLoadDialog(page: Page, pallet: LoadRequest) {
  const dialog = loadDialog(page);
  await dialog.getByLabel('Pallet number').fill(pallet.pallet_number);
  await dialog.getByLabel('Barcode').fill(pallet.barcode);
  await dialog.getByLabel('Product name').fill(pallet.product_name);
  await dialog.getByLabel('Quantity').fill(String(pallet.quantity));
  await dialog.getByLabel('Destination').selectOption(pallet.location_code);
}

export const submitLoad = (page: Page) =>
  loadDialog(page).getByRole('button', { name: 'Load', exact: true }).click();

export async function openUnloadDialog(page: Page, code: string) {
  await cell(page, code).click();
  await details(page).getByRole('button', { name: 'Unload', exact: true }).click();
  return unloadDialog(page);
}

export const confirmUnload = (page: Page) =>
  unloadDialog(page).getByRole('button', { name: 'Unload', exact: true }).click();
