import { expect, test, type Page } from '@playwright/test';
import { dismissPresentation } from './helpers/presentation';
import { diagnosticMessage } from '../../src/config/solutions';

async function openHome(page: Page, { locale = 'pt', path = '/' }: { locale?: 'pt' | 'en' | 'es'; path?: string } = {}) {
  await page.addInitScript(language => {
    localStorage.setItem('b2wide-language', language);
    localStorage.setItem('b2wide-cookie-consent-v1', JSON.stringify({ necessary: true, functional: false, analytics: false, marketing: false, updatedAt: new Date().toISOString() }));
    sessionStorage.setItem('b2wide-boot-seen', '1');
  }, locale);
  await page.context().route('https://wa.me/**', route => route.fulfill({ contentType: 'text/html', body: 'whatsapp' }));
  await page.goto(path);
  if (await page.locator('dialog[data-presentation][open]').count()) await dismissPresentation(page);
}

const quiz = (page: Page) => page.locator('#diagnostic-quiz');
const hero = (page: Page) => page.locator('[data-cta-section="hero"]');
const options = (page: Page) => quiz(page).getByRole('group').getByRole('button');

async function answer(page: Page, picks: number[]) {
  for (const [index, pick] of picks.entries()) {
    await expect(quiz(page).getByText(`Pergunta ${index + 1} de 5`)).toBeVisible();
    await options(page).nth(pick).click();
  }
}

test('hero CTA opens the quiz and the result goes to WhatsApp', async ({ page }) => {
  await openHome(page);
  await hero(page).click();
  await expect(quiz(page)).toBeVisible();
  await expect(quiz(page).getByText('Pergunta 1 de 5')).toBeVisible();
  await expect(quiz(page).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  await answer(page, [0, 2, 0, 1, 2]);
  await expect(quiz(page).getByRole('heading', { name: 'Seu diagnóstico' })).toBeVisible();
  await expect(quiz(page)).toContainText('Cardápio digital');
  const link = quiz(page).getByRole('link', { name: 'Continuar no WhatsApp' });
  expect(await link.evaluate(el => el.tagName)).toBe('A');
  await expect(link).toHaveAttribute('target', '_blank');
  const href = await link.getAttribute('href');
  expect(href).toMatch(/^https:\/\/wa\.me\//);
  expect(new URL(href!).searchParams.get('text')).toContain('1. Tipo de negócio:');
});

for (const section of ['comparacao', 'cta-final']) {
  test(`${section} CTA opens it too`, async ({ page }) => {
    await openHome(page);
    const cta = page.locator(`[data-cta-section="${section}"]`);
    await cta.scrollIntoViewIfNeeded();
    await cta.click();
    await expect(quiz(page)).toBeVisible();
    await expect(quiz(page).getByText('Pergunta 1 de 5')).toBeVisible();
  });
}

test('back keeps answers and is disabled on the first question', async ({ page }) => {
  await openHome(page);
  await hero(page).click();
  const back = quiz(page).getByRole('button', { name: 'Voltar' });
  await expect(back).toBeDisabled();
  await options(page).nth(0).click();
  await expect(quiz(page).getByText('Pergunta 2 de 5')).toBeVisible();
  await back.click();
  await expect(quiz(page).getByText('Pergunta 1 de 5')).toBeVisible();
  await expect(options(page).nth(0)).toHaveAttribute('aria-pressed', 'true');
});

test('skip goes straight to WhatsApp', async ({ page }) => {
  await openHome(page);
  await hero(page).click();
  const skip = quiz(page).getByRole('link', { name: 'Pular e falar direto' });
  const href = await skip.getAttribute('href');
  expect(href).toMatch(/^https:\/\/wa\.me\//);
  expect(new URL(href!).searchParams.get('text')).toBe(diagnosticMessage);
});

test('reopening starts fresh and focus returns to the opener', async ({ page }) => {
  await openHome(page);
  await hero(page).click();
  await answer(page, [1, 1]);
  await quiz(page).getByRole('button', { name: 'Fechar' }).click();
  await expect(quiz(page)).not.toBeVisible();
  await expect(hero(page)).toBeFocused();
  await hero(page).click();
  await expect(quiz(page).getByText('Pergunta 1 de 5')).toBeVisible();
});

test('Escape closes and the page scroll is locked while open', async ({ page }) => {
  await openHome(page);
  await hero(page).click();
  await expect(quiz(page)).toBeVisible();
  const before = await page.evaluate(() => scrollY);
  await page.mouse.move(10, 10);
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await page.keyboard.press('Escape');
  await expect(quiz(page)).not.toBeVisible();
});

test('modified clicks keep the WhatsApp link', async ({ page }) => {
  await openHome(page);
  page.on('popup', popup => popup.close().catch(() => {}));
  await hero(page).click({ modifiers: ['ControlOrMeta'] });
  await page.waitForTimeout(600);
  expect(await page.locator('#diagnostic-quiz[open]').count()).toBe(0);
});

test('falls back to the link when the quiz cannot load', async ({ page }) => {
  await openHome(page);
  await page.route('**/_next/static/chunks/**', route => route.abort());
  const popup = page.waitForEvent('popup');
  await hero(page).click();
  expect((await popup).url()).toMatch(/^https:\/\/wa\.me\//);
});

test('/#contact opens the quiz', async ({ page }) => {
  await openHome(page, { path: '/#contact' });
  await expect(quiz(page)).toBeVisible();
  await expect(quiz(page).getByText('Pergunta 1 de 5')).toBeVisible();
});

test('fits a 320px phone in Spanish', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openHome(page, { locale: 'es' });
  await hero(page).click();
  await expect(quiz(page).getByText('Pregunta 1 de 5')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const fits = await quiz(page).evaluate(el => el.scrollWidth <= el.clientWidth);
  expect(fits).toBe(true);
  for (let index = 0; index < 4; index += 1) {
    const option = options(page).nth(index);
    await option.scrollIntoViewIfNeeded();
    await expect(option).toBeInViewport();
  }
});
