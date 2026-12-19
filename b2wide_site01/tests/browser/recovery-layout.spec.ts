import { expect, test } from '@playwright/test';

for (const width of [320, 390, 932, 1440]) {
  test(`recovery keeps the access sheet in place across form, success and missing link at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => localStorage.setItem('b2wide-cookie-consent-v1', JSON.stringify({ necessary: true, functional: false, analytics: false, marketing: false, updatedAt: new Date().toISOString() })));
    let submissions = 0;
    await page.route('**/api/auth/reset-password', async route => {
      expect(route.request().postDataJSON().token).toBe('layout-fixture');
      submissions++;
      await route.fulfill({ json: { status: true } });
    });
    await page.goto('/portal/redefinir?token=layout-fixture');
    await expect(page.getByRole('heading', { name: 'Defina nova senha' })).toBeVisible();
    const checkLayout = async () => {
      await expect(width >= 1024 ? page.getByRole('complementary', { name: 'Sobre a B2WIDE' }) : page.locator('[data-auth-backdrop] img')).toBeVisible();
      await expect(page.getByRole('banner')).toHaveCount(0);
      await expect(page.locator('main aside')).toHaveCount(0);
      const geometry = await page.locator('[data-auth-sheet]').evaluate(sheet => {
        const bounds = sheet.getBoundingClientRect();
        return { center: bounds.x + bounds.width / 2, right: bounds.right, bottom: bounds.y + bounds.height, width: bounds.width, inset: parseFloat(getComputedStyle(sheet).paddingLeft), overflow: document.documentElement.scrollWidth > innerWidth };
      });
      expect(geometry.overflow).toBe(false);
      expect(geometry.width).toBeLessThanOrEqual(width >= 1024 ? width / 2 : 440);
      expect(geometry.inset).toBeGreaterThanOrEqual(18);
      if (width >= 1024) {
        expect(Math.round(geometry.right)).toBe(width);
        expect(Math.round(geometry.bottom)).toBe(900);
      } else {
        expect(Math.abs(geometry.center - width / 2)).toBeLessThan(1);
        expect(Math.round(geometry.bottom)).toBe(900);
      }
    };
    await checkLayout();
    await page.screenshot({ path: info.outputPath('recovery-form.png'), fullPage: true });
    await page.getByLabel('Nova senha', { exact: true }).fill('Layout-Password-12345!');
    await page.getByRole('button', { name: 'Mostrar senha', exact: true }).first().click();
    await expect(page.getByLabel('Nova senha', { exact: true })).toHaveAttribute('type', 'text');
    await page.getByLabel('Confirmar nova senha', { exact: true }).fill('Layout-Password-12345!');
    await page.getByRole('button', { name: 'Salvar nova senha' }).click();
    await expect(page.locator('[data-auth-confirmation]')).toHaveAttribute('data-auth-confirmation', 'success');
    await expect(page).toHaveURL('/portal/acesso');
    expect(submissions).toBe(1);
    await page.goto('/portal/redefinir');
    await expect(page.getByRole('heading', { name: 'Link necessário' })).toBeVisible();
    await checkLayout();
    await page.screenshot({ path: info.outputPath('recovery-missing-link.png'), fullPage: true });
  });
}

test('invalid recovery links retain the same glass panel and allow returning to login', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('b2wide-cookie-consent-v1', JSON.stringify({ necessary: true, functional: false, analytics: false, marketing: false, updatedAt: new Date().toISOString() })));
  await page.route('**/api/auth/reset-password', route => route.fulfill({ status: 400, json: { code: 'INVALID_TOKEN', message: 'Invalid token' } }));
  await page.goto('/portal/redefinir?token=expired-fixture');
  await page.getByLabel('Nova senha', { exact: true }).fill('Test-Password-12345!');
  await page.getByLabel('Confirmar nova senha', { exact: true }).fill('Test-Password-12345!');
  await page.getByRole('button', { name: 'Salvar nova senha' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'expirou ou já foi usado' })).toBeVisible();
  await expect(page.locator('[data-client-portal]')).toHaveCount(1);
  // An expired link cannot be retried: saving stays off and a new link is offered.
  await expect(page.getByRole('button', { name: 'Salvar nova senha' })).toBeDisabled();
  await expect(page.getByRole('link', { name: 'Pedir novo link' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('recovery-invalid-link.png'), fullPage: true });
  await page.getByRole('link', { name: 'Voltar ao login', exact: true }).click();
  await expect(page).toHaveURL('/portal/acesso');
});
