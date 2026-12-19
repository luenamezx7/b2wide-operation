import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/security/config', route => route.fulfill({ json: { required: false, configured: false, siteKey: '' } }));
});

test('login hydrates with nonce CSP; controls work in desktop and mobile themes', async ({ page }) => {
  const violations: string[] = [];
  page.on('pageerror', error => violations.push(error.message));
  page.on('console', message => { if (/violates.*Content Security Policy|hydration/i.test(message.text())) violations.push(message.text()); });
  const response = await page.goto('/portal/acesso');
  expect(response?.headers()['content-security-policy']).toContain("'nonce-");
  expect(response?.headers()['content-security-policy']).not.toContain("'unsafe-eval'");
  expect(response?.headers()['cache-control']).toContain('no-store');
  await page.getByLabel('Senha', { exact: true }).fill('test-password');
  await page.getByRole('button', { name: 'Mostrar senha' }).click();
  await expect(page.getByLabel('Senha', { exact: true })).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Ocultar senha' }).click();
  await expect(page.getByLabel('Senha', { exact: true })).toHaveAttribute('type', 'password');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(violations).toEqual([]);
});

test('legacy auth URLs redirect to the canonical routes', async ({ request }) => {
  const user = await request.get('/entrar', { maxRedirects: 0 });
  expect(user.status()).toBe(308); expect(user.headers().location).toContain('/portal/acesso');
  const login = await request.get('/login', { maxRedirects: 0 });
  expect(login.status()).toBe(308); expect(login.headers().location).toContain('/portal/acesso');
});

test('the operator area is not served by the public site', async ({ request }) => {
  for (const path of ['/admin-dashboard-su/secure-entry', '/dashboard']) {
    expect((await request.get(path, { maxRedirects: 0 })).status()).toBe(404);
  }
  expect(await (await request.get('/robots.txt')).text()).not.toMatch(/admin-dashboard-su|\/dashboard/);
});

test('private pages preserve callback and a forged cookie cannot authorize RSC', async ({ request }) => {
  for (const path of ['/conta', '/portal/seguranca']) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(new URL(response.headers().location, 'http://localhost:3100').searchParams.get('callbackUrl')).toBe(path);
  }
  const forged = await request.get('/conta', { headers: { Cookie: 'b2wide.session_token=forged' }, maxRedirects: 0 });
  expect(forged.status()).toBe(307);
  expect(forged.headers().location).toContain('/portal/acesso');
  const csrf = await request.post('/api/auth/sign-in/email', { headers: { Origin: 'https://attacker.example' }, data: {} });
  expect(csrf.status()).toBe(403);
});

test('password and MFA errors render accessibly against current Better Auth endpoints', async ({ page }) => {
  await page.route('**/api/auth/sign-in/email', route => route.fulfill({ json: { twoFactorRedirect: true } }));
  await page.route('**/api/auth/two-factor/verify-totp', route => route.fulfill({ status: 401, json: { code: 'INVALID_CODE', message: 'Invalid code' } }));
  await page.goto('/portal/acesso?callbackUrl=%2Fconta');
  await page.getByLabel('E-mail', { exact: true }).fill('test@example.test');
  await page.getByLabel('Senha', { exact: true }).fill('Test-Password-12345!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Verificação em duas etapas' })).toBeVisible();
  // Six digits complete the code and submit it on their own.
  await page.getByRole('textbox', { name: 'Código do autenticador, dígito 1 de 6' }).click();
  await page.keyboard.type('123456');
  await expect(page.locator('#login-feedback')).toContainText('Código inválido ou expirado');
  await page.getByRole('button', { name: 'Usar código de recuperação' }).click();
  await expect(page.getByLabel('Código de recuperação')).toBeVisible();
});

test('forgot password and email code submit to current endpoints; errors never stick busy state', async ({ page }) => {
  await page.route('**/api/auth/request-password-reset', route => route.fulfill({ json: { status: true } }));
  await page.route('**/api/auth/email-otp/send-verification-otp', route => route.fulfill({ status: 503, json: { code: 'EMAIL_UNAVAILABLE' } }));
  await page.goto('/portal/acesso');
  await page.getByRole('button', { name: 'Esqueceu a senha?', exact: true }).click();
  await page.getByLabel('E-mail', { exact: true }).fill('customer@example.test');
  await page.getByRole('button', { name: 'Enviar link de redefinição' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Se houver uma conta ativa' })).toBeVisible();
  await page.getByRole('button', { name: 'Voltar ao login' }).click();
  await page.getByRole('button', { name: 'Entrar com código por e-mail' }).click();
  await page.getByLabel('E-mail', { exact: true }).fill('customer@example.test');
  await page.getByRole('button', { name: 'Enviar código de verificação' }).click();
  await expect(page.locator('#login-feedback')).toContainText('temporariamente indisponível');
  await expect(page.getByRole('button', { name: 'Enviar código de verificação' })).toBeEnabled();
});

test('fields and the main action are 48px pills; a filled email stays legible on the glass', async ({ page }) => {
  await page.goto('/portal/acesso');
  const email = page.getByLabel('E-mail', { exact: true });
  await expect(email).toHaveCSS('height', '48px');
  await expect(email).toHaveCSS('border-top-left-radius', '999px');
  await expect(page.getByLabel('Senha', { exact: true })).toHaveCSS('border-top-left-radius', '999px');
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toHaveCSS('border-top-left-radius', '999px');
  await email.fill('person@example.com');
  await expect(email).toHaveCSS('color', 'rgb(255, 255, 255)');
});
