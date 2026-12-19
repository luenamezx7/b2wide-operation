import { expect, type Page } from '@playwright/test';

/** Open the optional experience through its real public control. */
export async function openPresentation(page: Page) {
  await page.getByRole('button', { name: 'Ver apresentação', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Apresentação B2WIDE' })).toBeFocused({ timeout: 15000 });
}

/** Finish an explicitly opened presentation through its keyboard scroll path. */
export async function enterPresentation(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Apresentação B2WIDE' });
  if (!await dialog.count()) return;
  await expect(dialog).toBeFocused({ timeout: 15000 });
  await page.keyboard.press('End');
  await expect(dialog).toHaveCount(0, { timeout: 20000 });
}

/** The cover is server-rendered; wait until its keyboard handler is mounted. */
export async function dismissPresentation(page: Page) {
  const dialog = page.locator('dialog[data-presentation]');
  await expect(dialog).toBeFocused();
  await page.keyboard.press('Escape');
}
