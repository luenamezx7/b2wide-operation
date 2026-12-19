import { expect, test } from '@playwright/test';

// On very slow PCs the scripts arrive after the CSS cover has already expired.
test('an expired opening cover never comes back over the page', async ({ page }) => {
  test.setTimeout(60000);
  await page.route('**/_next/**/*.js*', async route => { await new Promise(resolve => setTimeout(resolve, 6000)); await route.continue(); });
  await page.goto('/', { waitUntil: 'commit' });
  const dialog = page.locator('dialog[data-presentation]');
  await expect(dialog).toBeVisible();
  await expect(dialog).toBeHidden({ timeout: 8000 });
  await page.evaluate(() => {
    const seen = (window as unknown as { __reopened?: boolean });
    const watch = () => {
      const cover = document.querySelector('dialog[data-presentation]');
      if (cover && getComputedStyle(cover).visibility === 'visible' && getComputedStyle(cover).display !== 'none') seen.__reopened = true;
      requestAnimationFrame(watch);
    };
    watch();
  });
  await expect(dialog).toHaveCount(0, { timeout: 30000 });
  expect(await page.evaluate(() => (window as unknown as { __reopened?: boolean }).__reopened ?? false)).toBe(false);
});
