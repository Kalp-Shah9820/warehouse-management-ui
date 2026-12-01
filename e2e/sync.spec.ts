import { authFile, newPallet } from './helpers/api';
import { expect, test } from './helpers/test';
import {
  cell,
  cells,
  confirmUnload,
  details,
  fillLoadDialog,
  openLoadDialog,
  openUnloadDialog,
  submitLoad,
} from './helpers/ui';

/** The limit in the brief. */
const WITHIN_MS = 5000;

test('changes in one session appear in another within 5 seconds', async ({
  browser,
  technician,
}) => {
  const auditorContext = await browser.newContext({ storageState: authFile('AUDITOR') });
  const technicianContext = await browser.newContext({ storageState: authFile('TECHNICIAN') });
  const a = await auditorContext.newPage();
  const b = await technicianContext.newPage();

  const pallet = newPallet(await technician.freeCode());
  const code = pallet.location_code;
  await Promise.all([a.goto('/'), b.goto('/')]);
  await expect(cells(a)).toHaveCount(25);
  await expect(cell(a, code)).toHaveAttribute('data-state', 'free');
  await cell(a, code).click();

  await test.step('load', async () => {
    await openLoadDialog(b);
    await fillLoadDialog(b, pallet);
    await submitLoad(b);
    // The time includes the request itself, not only the refresh.
    await expect(cell(a, code)).toHaveAttribute('data-state', 'occupied', { timeout: WITHIN_MS });
    await expect(cell(a, code)).toContainText(pallet.pallet_number);
    // The details the auditor has open follow the change.
    await expect(details(a)).toContainText(pallet.barcode);
  });

  await test.step('unload', async () => {
    await expect(cell(b, code)).toHaveAttribute('data-state', 'occupied');
    await openUnloadDialog(b, code);
    await confirmUnload(b);
    await expect(cell(a, code)).toHaveAttribute('data-state', 'free', { timeout: WITHIN_MS });
    await expect(details(a)).not.toContainText(pallet.barcode);
  });

  await auditorContext.close();
  await technicianContext.close();
});
