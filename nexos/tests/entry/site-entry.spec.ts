import { expect, test } from '@playwright/test';
import { createHmac } from 'node:crypto';
import { createEntryToken } from '../../src/lib/site-entry';
import { entryFixtureSecret } from '../../playwright.entry.config';

test.beforeEach(async ({ page }) => {
  await page.route('https://challenges.cloudflare.com/**', route => route.fulfill({ contentType: 'application/javascript', body: `window.turnstile={render:function(target,options){window.entryOptions=options;document.querySelector(target).innerHTML='<button type="button" id="test-verify">Verificação de teste</button>';document.querySelector('#test-verify').onclick=function(){options.callback('browser-fixture-token')};return 'fixture';}};window.b2wideEntryReady();` }));
});

function clearance(userAgent: string) {
  const previous = process.env.SITE_ENTRY_SECRET;
  process.env.SITE_ENTRY_SECRET = entryFixtureSecret;
  try { return createEntryToken('clearance', userAgent).token; }
  finally { if (previous === undefined) delete process.env.SITE_ENTRY_SECRET; else process.env.SITE_ENTRY_SECRET = previous; }
}

test('fresh entry shows only verification, loads no home content/media and preserves the intended route', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => requests.push(request.url()));
  await page.goto('/privacidade?campaign=test');
  await expect(page).toHaveURL(/\/verificar\?next=/);
  await expect(page.getByRole('heading', { name: 'Verificação de segurança' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Verificação de teste' })).toBeVisible();
  await expect(page.locator('#hero, [data-presentation], .site-shell')).toHaveCount(0);
  expect(requests.some(url => /\/_next\/|\.mp4(?:\?|$)|\.woff2?(?:\?|$)/.test(url))).toBe(false);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/entry-${width}.png` });
  }
});

for (const size of [{ width: 390, height: 844 }, { width: 360, height: 640 }, { width: 1366, height: 768 }]) {
  test(`verification uses the access sheet @${size.width}x${size.height}: logo, landscape, sheet on the bottom edge, no scroll`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/verificar');
    const logo = page.locator('img[src="/b2wide-header-escura.svg"]');
    await expect(logo).toBeVisible();
    // Logo sits on the same left edge as the heading, at its own width.
    const [logoBox, titleBox] = [(await logo.boundingBox())!, (await page.getByRole('heading', { level: 1 }).boundingBox())!];
    expect(Math.round(logoBox.x)).toBe(Math.round(titleBox.x));
    expect(logoBox.width).toBeLessThan(200);
    await expect(page.locator('[data-auth-backdrop] img')).toHaveAttribute('src', /\/media\/auth-landscape-/);
    await expect(page.locator('[data-auth-backdrop]')).toHaveCSS('position', 'fixed');
    const main = (await page.locator('main').boundingBox())!;
    expect(Math.round(main.y + main.height)).toBe(size.height);
    await expect(page.locator('main')).toHaveCSS('border-top-left-radius', size.width < 768 ? '24px' : '28px');
    await expect(page.locator('main')).toHaveCSS('border-bottom-left-radius', '0px');
    expect(await page.evaluate(() => document.scrollingElement!.scrollHeight <= innerHeight)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('successful server confirmation opens the original page, and later navigation uses clearance', async ({ page, context }) => {
  await page.route('**/api/security/entry', async route => {
    expect(route.request().postDataJSON()).toEqual({ token: 'browser-fixture-token', next: '/privacidade?campaign=test' });
    const userAgent = route.request().headers()['user-agent'];
    await context.addCookies([{ name: 'b2wide-clearance', value: clearance(userAgent), domain: 'localhost', path: '/', httpOnly: true, sameSite: 'Lax' }]);
    await route.fulfill({ json: { redirectTo: '/privacidade?campaign=test' } });
  });
  await page.goto('/privacidade?campaign=test');
  await page.getByRole('button', { name: 'Verificação de teste' }).click();
  await expect(page).toHaveURL('/privacidade?campaign=test');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Política de Privacidade');
  await page.goto('/termos');
  await expect(page).toHaveURL('/termos');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Termos');
});

test('rejected confirmation and forged clearance keep the visitor outside the application', async ({ page, context }) => {
  await context.addCookies([{ name: 'b2wide-clearance', value: createHmac('sha256', 'attacker').update('forged').digest('hex'), domain: 'localhost', path: '/' }]);
  await page.route('**/api/security/entry', route => route.fulfill({ status: 403, json: { error: 'Verificação recusada.' } }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Verificação de teste' }).click();
  await expect(page.getByRole('status')).toHaveText('Verificação recusada.');
  const retry = page.getByRole('button', { name: 'Tentar novamente', exact: true });
  await expect(retry).toBeVisible();
  // Same primary as the access sheet: pink pill, 48px.
  await expect(retry).toHaveCSS('border-top-left-radius', '999px');
  await expect(retry).toHaveCSS('background-color', 'rgb(255, 63, 159)');
  await expect(retry).toHaveCSS('height', '48px');
  await expect(page).toHaveURL(/\/verificar\?/);
  await expect(page.locator('#hero')).toHaveCount(0);
});

test('HTTP and RSC requests without clearance never receive the home document', async ({ request }) => {
  for (const headers of [{}, { RSC: '1', 'Next-Router-Prefetch': '1', Accept: 'text/x-component' }] as Record<string, string>[]) {
    const response = await request.get('/', { headers, maxRedirects: 0 });
    expect(response.status()).toBe(303);
    expect(response.headers().location).toContain('/verificar?next=');
    expect(await response.text()).not.toContain('hero-title');
  }
  const denied = await request.post('/api/security/entry', { headers: { Origin: 'http://localhost:3110' }, data: { token: 'forged' } });
  expect(denied.status()).toBe(403);
  expect(denied.headers()['set-cookie']).toBeUndefined();
});
