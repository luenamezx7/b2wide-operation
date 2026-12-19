import { expect, test } from '@playwright/test';
import { enterPresentation } from './helpers/presentation';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('b2wide-cookie-consent-v1', JSON.stringify({ necessary: true, functional: false, analytics: false, marketing: false, updatedAt: new Date().toISOString() })));
  await page.goto('/');
  await enterPresentation(page);
  await expect(page.locator('.landing-page')).toHaveAttribute('data-edge-spring', 'ready');
});

test('trackpad stretches the top without scrolling, settles, and leaves ordinary scrolling free', async ({ page }) => {
  const root = page.locator('.landing-page');
  const headerBefore = await page.locator('header[role="banner"]').boundingBox();
  await page.mouse.move(650, 400);
  // Sample in the dispatch frame; a wheel burst releases after 90 ms.
  const pulled = await page.locator('#hero').evaluate(async el => {
    // Trackpad-sized pixel deltas; a stepped mouse wheel does not stretch the page.
    for (let i = 0; i < 12; i++) el.dispatchEvent(new WheelEvent('wheel', { deltaY: -22.5, bubbles: true, cancelable: true }));
    // Read after the frame that paints the coalesced pull (well before the 90 ms release).
    await new Promise(resolve => requestAnimationFrame(() => resolve(null)));
    return { offset: parseFloat(document.querySelector<HTMLElement>('.landing-page')!.style.getPropertyValue('--edge-top')), scroll: scrollY, hero: el.getBoundingClientRect().top, header: document.querySelector('header[role="banner"]')!.getBoundingClientRect().top };
  });
  expect(pulled.offset).toBeGreaterThan(20);
  // The stretch is a transform: the real scroll position never moves.
  expect(pulled.scroll).toBe(0);
  expect(pulled.hero).toBeGreaterThan(20);
  expect(pulled.header).toBeCloseTo(headerBefore!.y, 1);
  await expect.poll(() => root.evaluate(el => el.style.getPropertyValue('--edge-top'))).toBe('0px');
  await expect(page.locator('#main-content')).toHaveCSS('translate', 'none');
  await page.mouse.wheel(0, 500);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
  expect(await root.evaluate(el => el.style.getPropertyValue('--edge-top'))).toBe('0px');
});

test('a stepped mouse wheel at the top does not stretch the page', async ({ page }) => {
  const root = page.locator('.landing-page');
  await page.locator('#hero').evaluate(el => el.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, deltaMode: 1, bubbles: true, cancelable: true })));
  expect(await root.evaluate(el => el.dataset.edgeSpring)).toBe('ready');
  expect(await root.evaluate(el => el.style.getPropertyValue('--edge-top') || '0px')).toBe('0px');
});

test('the bottom edge has no spring: the page simply ends', async ({ page }) => {
  const root = page.locator('.landing-page');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const y = await page.evaluate(() => scrollY);
  await page.locator('#brand-closing').dispatchEvent('touchstart', { touches: [{ identifier: 0, clientX: 650, clientY: 650 }] });
  await page.locator('#brand-closing').dispatchEvent('touchmove', { touches: [{ identifier: 0, clientX: 650, clientY: 250 }] });
  await page.locator('#brand-closing').evaluate(el => { for (let i = 0; i < 8; i++) el.dispatchEvent(new WheelEvent('wheel', { deltaY: 22.5, bubbles: true, cancelable: true })); });
  expect(await root.evaluate(el => el.dataset.edgeSpring)).toBe('ready');
  expect(await page.locator('[data-edge-stage]').evaluate(el => el.style.transform)).toBe('');
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await page.locator('#brand-closing').dispatchEvent('touchend', { touches: [] });
});

test('the top stays within the stretch limit even with a large pull', async ({ page }) => {
  const root = page.locator('.landing-page');
  await page.locator('#hero').dispatchEvent('touchstart', { touches: [{ identifier: 0, clientX: 650, clientY: 0 }] });
  await page.locator('#hero').dispatchEvent('touchmove', { touches: [{ identifier: 0, clientX: 650, clientY: 10000 }] });
  const limit = 150;
  const top = await root.evaluate(el => parseFloat(el.style.getPropertyValue('--edge-top')));
  expect(top).toBeGreaterThan(limit * .8);
  expect(top).toBeLessThanOrEqual(limit);
  await page.locator('#hero').dispatchEvent('touchend', { touches: [] });
  await expect.poll(() => root.evaluate(el => el.style.getPropertyValue('--edge-top'))).toBe('0px');
});

test.describe('native mobile scrolling', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

test('touch pulls the top and cancels cleanly', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const root = page.locator('.landing-page');
  const gesture = async (target: string, start: number, end: number) => {
    await page.locator(target).dispatchEvent('touchstart', { touches: [{ identifier: 0, clientX: 180, clientY: start }] });
    await page.locator(target).dispatchEvent('touchmove', { touches: [{ identifier: 0, clientX: 180, clientY: end }] });
  };
  await gesture('#hero', 300, 500);
  await expect.poll(() => root.evaluate(el => parseFloat(el.style.getPropertyValue('--edge-top')))).toBeGreaterThan(20);
  await page.locator('#hero').dispatchEvent('touchcancel', { touches: [] });
  await expect.poll(() => root.evaluate(el => el.style.getPropertyValue('--edge-top'))).toBe('0px');
});

});
