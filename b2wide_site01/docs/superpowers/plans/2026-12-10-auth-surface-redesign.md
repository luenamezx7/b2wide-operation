# Redesign das telas de acesso e do portal — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar o fundo Silk por uma paisagem estática com uma folha de vidro escuro que sobe do rodapé, uniforme em todas as telas de acesso, no portal do cliente, nas páginas legais e em `/verificar`.

**Architecture:** Um componente `AuthShell` (fundo + folha, modos `fixed` e `scroll`) substitui `ClientPortalSurface` em todos os usos. O `LoginForm` é dividido em etapas que usam peças de formulário compartilhadas; a lógica de autenticação (`authClient`, Turnstile, guard/phase) não muda. `/verificar` recebe o mesmo visual em CSS inline.

**Tech Stack:** Next.js 16.4 (App Router, ler `node_modules/next/dist/docs/` antes de usar APIs do Next), React 19, CSS Modules, better-auth client, Playwright (`PLAYWRIGHT_CHANNEL=chrome`), node:test, sharp.

**Spec:** `docs/superpowers/specs/2026-12-10-auth-surface-redesign-design.md`

## Global Constraints

- Fundo: paisagem `images/vv2tech.jpg` pré-tratada no arquivo: `grayscale(1) contrast(1.15) brightness(.82)`, enquadramento do hero (escala 1.22 ancorada no topo); nenhum `filter` CSS sobre a imagem em tempo real; sem parallax, sem WebGL, sem animação contínua.
- Sombra do fundo = a do hero: `linear-gradient(180deg, rgb(3 6 12 / 70%) 0%, rgb(3 6 12 / 40%) 42%, rgb(0 0 0 / 30%) 62%, rgb(0 0 0 / 62%) 82%, #000 100%)`; grão `/media/hero-grain.png`, `opacity: .05`, `mix-blend-mode: overlay`.
- Vidro: `background: rgb(14 14 18 / 48%)`; `backdrop-filter: blur(22px) saturate(1.2)`; borda `1px solid rgb(255 255 255 / 14%)` sem borda inferior; raio 28px só nos cantos de cima (24px abaixo de 768px).
- Folha: largura 440px (modo `fixed`) e 720px (modo `scroll`); topo `max(56px, 14vh)`; abaixo de 768px largura total, sem bordas laterais, topo `22vh` no modo `fixed`; encosta na borda inferior; `padding-bottom` inclui `env(safe-area-inset-bottom)`.
- Campos e botões em pílula (`border-radius: 999px`), altura 48px; campo `background: rgb(255 255 255 / 7%)`, borda `rgb(255 255 255 / 16%)`; botão principal `#ff3f9f` (`--purple-400`) com texto branco; links de destaque `#ffaad8` (`--purple-300`).
- Contraste de todo texto (placeholder incluso) ≥ 4.5:1 (WCAG AA).
- Telas `fixed` sem rolagem da página; se não couber, a folha rola por dentro (`overflow-y: auto; overscroll-behavior: contain`).
- O site anima em qualquer máquina: não condicionar animações a `prefers-reduced-motion` (decisão de 2026-12-09), mas não há animação contínua nesta superfície.
- Manter na raiz da superfície os atributos `data-client-portal` e `data-portal-theme="dark"` (o `BrandLogo` depende deles).
- Lógica de autenticação, rotas e textos de erro não mudam (exceto onde um passo diz).
- Commits na branch `perf/otimizacao-mobile`, só quando o usuário autorizar; sem push/deploy sem "publica".

## Review Focus

- Teclado do celular aberto (viewport 390×400): o botão principal precisa continuar alcançável rolando dentro da folha, e a página em si não pode rolar. → Task 2 e Task 4.
- Troca de etapa com conteúdo maior (ex.: login → 2FA com código de recuperação, ou erro inline aparecendo): a folha não pode cortar conteúdo nem criar rolagem da página. → Task 4.
- Autofill do navegador em campo escuro (Chrome pinta fundo amarelo/claro): o texto precisa continuar legível dentro da pílula. → Task 3.
- `prefers-reduced-transparency` / navegador sem `backdrop-filter`: o vidro precisa cair para um fundo opaco legível (`rgb(14 14 18 / 92%)`). → Task 2 (revisão de CSS; sem teste automático possível no Chrome).
- `forced-colors: active` (alto contraste do Windows): campos, botões e folha precisam continuar com bordas visíveis. → Task 2.

---

## Mapa de arquivos

- Criar `scripts/build-auth-backdrop.mjs` — gera os WebP pré-tratados.
- Criar `public/media/auth-landscape-1600.webp`, `public/media/auth-landscape-2560.webp`, `public/media/auth-landscape-mobile.webp`.
- Criar `src/components/auth/AuthShell.tsx` + `AuthShell.module.css` — fundo, folha, tema escuro do conteúdo.
- Criar `src/components/auth/AuthFields.tsx` + `AuthForm.module.css` — peças do formulário e estilos de todas as etapas.
- Criar `src/components/auth/steps/PasswordStep.tsx`, `ForgotStep.tsx`, `EmailCodeStep.tsx`, `TwoFactorStep.tsx`.
- Modificar `LoginForm.tsx`, `CustomerAuthPanel.tsx`, `ResetPasswordForm.tsx`, `EmailCodeChallenge.tsx`, `SecuritySettings.tsx`, `AccountClient.tsx`, `LegalPage.tsx`, `src/app/conta/page.tsx`, `src/app/portal/*/page.tsx`, `src/app/verificar/route.ts`, `src/components/BrandLogo.module.css` (só se os seletores mudarem).
- Apagar `ClientPortalSurface.tsx/.module.css`, `SilkBackground.tsx`, `silk-shader.ts`, `silk-background-engine.ts`, `PortalGlassOptics.tsx`, `LoginForm.module.css`.
- Testes: criar `tests/browser/auth-shell.spec.ts` e `tests/auth-backdrop.test.mjs`; apagar `tests/browser/portal-silk.spec.ts`; atualizar `login.spec.ts`, `auth-regressions.spec.ts`, `email-code.spec.ts`, `auth-confirmation.spec.ts`, `login-premium.spec.ts`, `login-copy.spec.ts`, `recovery-layout.spec.ts`, `identity.spec.ts`, `tests/portal-authenticated-ui.test.mjs`.

Comandos de teste usados em todo o plano:
- Navegador: `npm run build && PLAYWRIGHT_CHANNEL=chrome npx playwright test <spec> --reporter=line --global-timeout=480000`
- Unitário: `node --test tests/auth-backdrop.test.mjs`
- Estático: `npx tsc --noEmit -p . && npx eslint src tests`

---

### Task 1: Imagens pré-tratadas do fundo

**Files:**
- Create: `scripts/build-auth-backdrop.mjs`
- Create: `public/media/auth-landscape-{1600,2560,mobile}.webp`
- Test: `tests/auth-backdrop.test.mjs`

**Interfaces:**
- Produces: `/media/auth-landscape-1600.webp` (1600 px de largura), `/media/auth-landscape-2560.webp` (2560 px), `/media/auth-landscape-mobile.webp` (900×1600, recorte vertical centrado em 56% horizontal).

- [ ] **Step 1: Write the failing test** `tests/auth-backdrop.test.mjs`

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
for (const [file, width, height] of [['1600', 1600], ['2560', 2560], ['mobile', 900, 1600]]) {
  test(`auth landscape ${file} is pre-graded grayscale webp`, async () => {
    const image = sharp(`public/media/auth-landscape-${file}.webp`);
    const meta = await image.metadata();
    assert.equal(meta.format, 'webp');
    assert.equal(meta.width, width);
    if (height) assert.equal(meta.height, height);
    const { channels } = await image.stats();
    // Grayscale baked in: R, G and B means stay within 1 level of each other.
    assert.ok(Math.abs(channels[0].mean - channels[1].mean) < 1 && Math.abs(channels[1].mean - channels[2].mean) < 1);
    assert.ok((await sharp(`public/media/auth-landscape-${file}.webp`).toBuffer()).length < 400_000);
  });
}
```

- [ ] **Step 2: Run** `node --test tests/auth-backdrop.test.mjs` — Expected: FAIL (arquivos não existem).
- [ ] **Step 3: Implement** `scripts/build-auth-backdrop.mjs`: lê `images/vv2tech.jpg`; recorta para reproduzir `scale(1.22)` ancorado no topo (região de largura `W/1.22`, altura `H/1.22`, x centrado, y=0); aplica `grayscale()`, `linear(1.15, -(0.15*128))` para o contraste e `modulate({ brightness: .82 })`; exporta WebP `quality: 72` em 1600 e 2560 de largura e a versão `mobile` 900×1600 com `fit: 'cover', position` em 56% horizontal. Converter para 3 canais (`toColourspace('srgb')`) para manter o arquivo compatível com todos os navegadores.
- [ ] **Step 4: Run** `node scripts/build-auth-backdrop.mjs && node --test tests/auth-backdrop.test.mjs` — Expected: 3 pass.
- [ ] **Step 5: Comparar visualmente** com o hero: abrir uma das imagens geradas e o hero em `/` lado a lado; o tom deve bater com o fundo do hero. Ajustar os parâmetros se ficar mais claro/escuro.
- [ ] **Step 6: Commit** `feat(auth): pre-graded landscape assets for the auth surface`

### Task 2: `AuthShell` substitui o Silk em todas as páginas

**Files:**
- Create: `src/components/auth/AuthShell.tsx`, `src/components/auth/AuthShell.module.css`
- Modify: `LoginForm.tsx`, `CustomerAuthPanel.tsx`, `AccountClient.tsx`, `LegalPage.tsx`, `src/app/conta/page.tsx`, `src/app/portal/seguranca/page.tsx`
- Delete: `ClientPortalSurface.tsx`, `ClientPortalSurface.module.css`, `SilkBackground.tsx`, `silk-shader.ts`, `silk-background-engine.ts`, `PortalGlassOptics.tsx`, `tests/browser/portal-silk.spec.ts`
- Test: `tests/browser/auth-shell.spec.ts`

**Interfaces:**
- Consumes: imagens da Task 1.
- Produces: `export function AuthShell({ mode, children }: { mode: 'fixed' | 'scroll'; children: ReactNode })` em `AuthShell.tsx`. Renderiza `<div data-client-portal data-portal-theme="dark" data-auth-shell={mode}>` com `<div data-auth-backdrop aria-hidden>` (imagem via `<picture>` com `source media="(max-width: 767px)"` → mobile e `srcset` 1600w/2560w, `alt=""`, `fetchpriority="high"`, mais sombra e grão) e `<div data-auth-sheet>` com os filhos. No modo `scroll`, os filhos que forem `PageHeader` ficam fora da folha: a API para isso é a prop opcional `header?: ReactNode`, renderizada acima da folha.
- Produces (CSS): variáveis de tema escuro do conteúdo (portadas do bloco `.page[data-portal-theme='dark']` de `ClientPortalSurface.module.css`: `--foreground`, `--muted-foreground`, `--border`, `--input`, `--ring`, `--card`, `--destructive`, inputs, botões, alertas, `.page-intro`, `.page-footer`, `[data-portal-glass]`), agora sobre o vidro novo.

- [ ] **Step 1: Write the failing test** `tests/browser/auth-shell.spec.ts`

```ts
const fixed = ['/portal/acesso', '/portal/acesso?mode=forgot', '/portal/acesso?mfa=required', '/portal/redefinir', '/portal/redefinir?token=x'];
const sizes = [{ width: 1366, height: 768 }, { width: 390, height: 844 }, { width: 360, height: 640 }];
for (const path of fixed) for (const size of sizes) {
  test(`${path} @${size.width}x${size.height}: static backdrop, sheet on the bottom edge, no page scroll`, async ({ page }) => {
    await page.setViewportSize(size); await page.goto(path);
    await expect(page.locator('[data-auth-backdrop] img')).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(0);
    const box = await page.locator('[data-auth-sheet]').boundingBox();
    expect(Math.round(box!.y + box!.height)).toBe(size.height);
    expect(await page.evaluate(() => document.scrollingElement!.scrollHeight <= innerHeight)).toBe(true);
    expect(await page.locator('[data-auth-backdrop] img').evaluate(el => getComputedStyle(el).filter)).toBe('none');
  });
}
test('short viewport (keyboard open) scrolls inside the sheet, never the page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 400 }); await page.goto('/portal/acesso');
  const submit = page.getByRole('button', { name: 'Entrar', exact: true });
  await submit.scrollIntoViewIfNeeded(); await expect(submit).toBeInViewport();
  expect(await page.evaluate(() => document.scrollingElement!.scrollTop)).toBe(0);
});
test('legal page scrolls with a fixed backdrop and the sheet reaching the page end', async ({ page }) => {
  await page.goto('/privacidade');
  expect(await page.evaluate(() => document.scrollingElement!.scrollHeight > innerHeight)).toBe(true);
  await page.evaluate(() => scrollTo(0, document.scrollingElement!.scrollHeight));
  const sheet = await page.locator('[data-auth-sheet]').boundingBox();
  expect(Math.round(sheet!.y + sheet!.height)).toBe(page.viewportSize()!.height);
  await expect(page.locator('[data-auth-backdrop]')).toHaveCSS('position', 'fixed');
});
test('forced colors keep the sheet and fields bordered', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' }); await page.goto('/portal/acesso');
  await expect(page.locator('[data-auth-sheet]')).not.toHaveCSS('border-top-style', 'none');
  await expect(page.getByLabel('E-mail', { exact: true })).not.toHaveCSS('border-top-style', 'none');
});
```

(O Chrome não permite desligar `backdrop-filter`, então a queda para vidro opaco não tem teste automático: o CSS precisa ter `@supports not (backdrop-filter: blur(1px))` e `@media (prefers-reduced-transparency: reduce)`, ambos com `background: rgb(14 14 18 / 92%)`, e isso é conferido na revisão.)

- [ ] **Step 2: Run** o spec — Expected: FAIL (`[data-auth-backdrop]` não existe; canvas do Silk presente).
- [ ] **Step 3: Implement** `AuthShell` e o CSS com os valores das Global Constraints. Modo `fixed`: raiz `height: 100dvh; overflow: hidden`; folha `position: absolute; bottom: 0; top: max(56px, 14vh)` (22vh abaixo de 768px), `overflow-y: auto`, conteúdo fluindo do topo; o pé da folha (links legais e "Voltar ao site") com `margin-top: auto`. Abaixo de 520px de altura, o topo da folha cai para 16px (`@media (max-height: 520px)`), e o que ainda não couber rola dentro da folha. Modo `scroll`: raiz `min-height: 100dvh`; fundo `position: fixed`; `header` acima; folha `position: relative; margin-top: max(56px, 14vh)`; `min-height: calc(100dvh - max(56px, 14vh))` para encostar embaixo quando o conteúdo for curto.
- [ ] **Step 4: Trocar os usos**: `ClientPortalSurface` → `AuthShell mode="fixed"` em `LoginForm` e `CustomerAuthPanel`; `AuthShell mode="scroll" header={<PageHeader …/>}` em `AccountClient`, `LegalPage`, `conta/page.tsx` (503) e `seguranca/page.tsx` (tirando o `PageHeader`/`AuthHeader` de dentro do conteúdo). Apagar os arquivos do Silk e `portal-silk.spec.ts`. Conferir com `grep -rn "ClientPortalSurface\|SilkBackground\|PortalGlassOptics" src tests` → vazio.
- [ ] **Step 5: Run** o spec + `npx tsc --noEmit -p . && npx eslint src tests` — Expected: tudo passa.
- [ ] **Step 6: Commit** `feat(auth): static landscape shell replaces the Silk surface`

### Task 3: Peças de formulário em pílula

**Files:**
- Create: `src/components/auth/AuthFields.tsx`, `src/components/auth/AuthForm.module.css`
- Modify: `src/components/ui/otp-input.tsx` (só aceitar `className` nas células já existe? se não, adicionar prop `cellClassName?: string`)
- Test: `tests/browser/login.spec.ts` (atualizar o primeiro teste)

**Interfaces:**
- Produces, em `AuthFields.tsx`:
  - `AuthField({ id, label, error, hint, ...inputProps }: { id: string; label: string; error?: string; hint?: ReactNode } & ComponentProps<'input'>)` — rótulo acima (12px, peso 500, recuo 14px), pílula 48px, `aria-invalid`/`aria-describedby` ligados ao erro (`${id}-error`) e à dica (`${id}-hint`).
  - `PasswordField(props: Omit<AuthFieldProps, 'type'> & { capsLockId?: string })` — `AuthField` + botão "Mostrar senha"/"Ocultar senha" (`aria-pressed`, mantém seleção ao alternar, como `togglePassword` atual) + aviso "Caps Lock ativado" (`role="status"`).
  - `AuthSubmit({ children, loading, ...buttonProps })` — pílula 48px rosa; `AuthSecondary` — pílula com contorno; `AuthTextButton` — link-botão `#ffaad8`.
  - `AuthCode = OtpInput` com `cellClassName={styles.codeCell}` (células arredondadas 48px no mesmo material).
- Produces (CSS) `AuthForm.module.css`: `.field`, `.label`, `.pill`, `.pill[aria-invalid='true']`, `.error`, `.hint`, `.submit`, `.secondary`, `.textButton`, `.codeCell`, `.alternate` (dois secundários lado a lado, empilham abaixo de 360px), `.legal` (pé da folha). Autofill: `input:-webkit-autofill { -webkit-text-fill-color: #fff; -webkit-box-shadow: 0 0 0 1000px #23232a inset; caret-color: #fff }`.

- [ ] **Step 1: Atualizar o teste** em `login.spec.ts`: `login hydrates with nonce CSP; controls work in desktop and mobile themes` passa a também verificar `await expect(page.getByLabel('E-mail', { exact: true })).toHaveCSS('border-top-left-radius', /(999|\d{2,})px/)` e altura 48px (`toHaveCSS('height', '48px')`), e um novo teste `filled email stays legible` que preenche o campo e verifica `toHaveCSS('color', 'rgb(255, 255, 255)')`. O autofill do Chrome não pode ser disparado no Playwright: a regra `:-webkit-autofill` abaixo é conferida na revisão.
- [ ] **Step 2: Run** — Expected: FAIL (campo atual não é pílula/48px).
- [ ] **Step 3: Implement** `AuthFields.tsx` e `AuthForm.module.css` com os valores das Global Constraints; usar as peças no `PasswordStep` provisório (o próprio `LoginForm` atual, trocando só os campos e botões de login) para o teste exercitar.
- [ ] **Step 4: Run** `login.spec.ts` — Expected: os testes novos passam; anotar quais dos antigos falham (eles são reescritos na Task 4).
- [ ] **Step 5: Commit** `feat(auth): pill fields, password field and buttons for the auth sheet`

### Task 4: `LoginForm` dividido em etapas

**Files:**
- Create: `src/components/auth/steps/PasswordStep.tsx`, `ForgotStep.tsx`, `EmailCodeStep.tsx`, `TwoFactorStep.tsx`
- Modify: `LoginForm.tsx`, `EmailCodeChallenge.tsx`
- Delete: `LoginForm.module.css` (estilos migram para `AuthForm.module.css`)
- Test: `login.spec.ts`, `auth-regressions.spec.ts`, `email-code.spec.ts`, `auth-confirmation.spec.ts`, `login-premium.spec.ts`, `login-copy.spec.ts`, `tests/browser/auth-shell.spec.ts`

**Interfaces:**
- Consumes: `AuthShell` (Task 2), peças da Task 3.
- Produces: `LoginForm` mantém a assinatura atual `{ confirmationError?, callbackUrl?, initialStep?: 'credentials' | 'totp', initialMode?: 'login' | 'forgot', verified? }`. Ele guarda o estado compartilhado (`busy`, `error`, `message`, `captcha`/`captchaKey`, `authPhase`, `destination`, `guard`, `finishLogin`, `goMode`) e renderiza uma etapa:
  - `PasswordStep({ busy, error, rejected, onSubmit(email, password), onForgot, onEmailCode, onPasskey, captcha })`
  - `ForgotStep({ busy, error, sentTo, resendIn, onSubmit(email), onResend, onOtherEmail, onBack, captcha })`
  - `EmailCodeStep({ busy, error, email, onSubmit(email), onBack, challenge })` — `challenge` é o `EmailCodeChallenge` existente, que passa a usar `AuthCode`/`AuthSubmit`.
  - `TwoFactorStep({ busy, error, backup, onVerify(code), onToggleBackup, onSignOut })`
- Textos (títulos, descrições, rótulos, erros) são os mesmos de hoje no `LoginForm.tsx`; nenhum texto novo.
- Atributos que os testes usam continuam: `id="login-title"`, `#login-feedback`, `[data-reset-sent]`, `[data-email-code-challenge]`, `[data-login-feedback]`, `[data-auth-card]` (agora na folha).

- [ ] **Step 1: Atualizar os specs de comportamento** para o novo DOM: erro inline em `#login-feedback` (não mais `[data-slot="alert"]` no fluxo do cliente — corrige as falhas antigas de `auth-regressions` "unavailable CAPTCHA" e `login.spec` "forgot password…"); 2FA usa `page.getByRole('group', { name: 'Código do autenticador' })` (corrige a ambiguidade do `getByLabel`); apagar o teste `signup validates passwords…` (cadastro público desligado no servidor); `reset validates token errors…` revisado na Task 5. Acrescentar em `auth-shell.spec.ts`: para cada etapa (login, esqueci + enviado, código por e-mail pedido + digitar, 2FA app + recuperação, erro inline visível) em 360×640 e 390×400, a página não rola e o botão principal fica alcançável.
- [ ] **Step 2: Run** os specs listados — Expected: FAIL nos pontos que dependem da divisão.
- [ ] **Step 3: Implement** as quatro etapas e o `LoginForm` coordenador. Altura da folha muda suavemente entre etapas com `ResizeTransition` (já existe). `AuthTransition` continua envolvendo o conteúdo da folha.
- [ ] **Step 4: Run** todos os specs listados + `npx tsc --noEmit -p . && npx eslint src tests` — Expected: tudo passa.
- [ ] **Step 5: Commit** `refactor(auth): split the login into steps on the new sheet`

### Task 5: Redefinir senha e "Link necessário"

**Files:**
- Modify: `ResetPasswordForm.tsx`, `CustomerAuthPanel.tsx`, `PasswordStrengthMeter.tsx` (cores para o vidro escuro), `src/app/portal/redefinir/page.tsx`
- Test: `tests/browser/recovery-layout.spec.ts`, `auth-regressions.spec.ts` (`reset validates token errors and does not require a session`)

**Interfaces:**
- Consumes: `AuthShell mode="fixed"`, `PasswordField`, `AuthField`, `AuthSubmit` (Task 3).
- Produces: `CustomerAuthPanel` com a mesma assinatura de hoje, agora renderizando a folha padrão (logo, título, descrição, conteúdo, pé com "Precisa de ajuda? Fale com a B2WIDE" e "Voltar ao login").

- [ ] **Step 1: Atualizar** `recovery-layout.spec.ts` para o novo DOM e corrigir `reset validates token errors…`: com `resetPassword` mockado para `{ status: 400, json: { code: 'INVALID_TOKEN', message: 'invalid token' } }`, o erro aparece inline (`#reset-feedback`), o botão "Pedir novo link" aparece e "Salvar nova senha" fica desabilitado.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement**: nova senha com `PasswordField` + medidor de força; confirmar com `PasswordField`; erro inline com `id="reset-feedback"` dentro do formulário (em vez do `Alert` fora dele).
- [ ] **Step 4: Run** os dois specs + `auth-shell.spec.ts` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(auth): password reset on the new sheet`

### Task 6: Conta, segurança e páginas legais no modo rolável

**Files:**
- Modify: `AccountClient.tsx` (+ seu CSS module), `SecuritySettings.tsx` + `SecuritySettings.module.css`, `LegalPage.tsx`, `src/components/PageStatus.tsx` (se precisar de cor), `src/app/conta/page.tsx`, `src/app/portal/seguranca/page.tsx`
- Test: `tests/browser/identity.spec.ts`, `tests/browser/page-consistency.spec.ts`, `tests/portal-authenticated-ui.test.mjs`, `tests/browser/auth-shell.spec.ts`

**Interfaces:**
- Consumes: `AuthShell mode="scroll" header=…`, peças da Task 3 (inputs e botões das configurações de segurança e do perfil passam a ser pílulas).

- [ ] **Step 1: Acrescentar** em `auth-shell.spec.ts`: `/privacidade`, `/termos`, `/cookies`, `/lgpd`, `/reembolso` em 1366 e 390 — folha presente, fundo fixo, sem `canvas`, rodapé (`.page-footer`) dentro da folha, contraste do parágrafo ≥ 4.5 (calcular com `getComputedStyle` cor do texto vs `rgb(14 14 18)`). Atualizar `portal-authenticated-ui.test.mjs` para procurar `[data-auth-sheet]` em vez de seletores do Silk.
- [ ] **Step 2: Run** — Expected: FAIL nos pontos novos.
- [ ] **Step 3: Implement**: cards internos da conta/segurança viram blocos dentro da folha (sem vidro sobre vidro: fundo `rgb(255 255 255 / 4%)`, borda `rgb(255 255 255 / 10%)`, raio 20px); campos e botões com as peças da Task 3; `.page-intro` sem cartão próprio (título direto na folha).
- [ ] **Step 4: Run** os specs + `node --use-system-ca --conditions=react-server --import tsx --test tests/portal-authenticated-ui.test.mjs` (usa `DATABASE_URL` do `.env.local` num schema temporário) — Expected: PASS.
- [ ] **Step 5: Commit** `feat(portal): account, security and legal pages on the scrolling sheet`

### Task 7: `/verificar`

**Files:**
- Modify: `src/app/verificar/route.ts`
- Test: `tests/browser/auth-shell.spec.ts` (novo teste) e o spec de entrada existente (`npm run test:entry:browser`)

**Interfaces:**
- Consumes: `/media/auth-landscape-*.webp`, `/media/hero-grain.png`, `/b2wide-header-escura.svg`.

- [ ] **Step 1: Acrescentar teste**: com `SITE_ENTRY` ligado não é possível no servidor de teste padrão; usar o spec de entrada (`playwright.entry.config.ts`) e acrescentar nele: a página tem `img[src="/b2wide-header-escura.svg"]`, o `main` encosta na borda inferior em 390×844 e não há rolagem.
- [ ] **Step 2: Run** `npm run test:entry:browser` — Expected: FAIL.
- [ ] **Step 3: Implement**: reescrever o `<style>` inline com fundo (`<picture>` com os mesmos arquivos), sombra, grão, folha de vidro (se `backdrop-filter` não for suportado, `rgb(14 14 18 / 92%)`), botão "Tentar novamente" em pílula rosa, logo SVG no lugar do texto "B2WIDE". O CSP do documento já permite `img-src 'self'`; manter o nonce do script.
- [ ] **Step 4: Run** `npm run test:entry:browser` e `npm run test:entry` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(entry): verification page on the auth sheet`

### Task 8: Verificação final e aprovação visual

- [ ] **Step 1:** `npx tsc --noEmit -p . && npx eslint . && npm run test:security && npm run test:unit && npm run build` — Expected: sem erros.
- [ ] **Step 2:** Rodar todos os specs de autenticação/portal: `auth-shell login auth-regressions email-code auth-confirmation login-premium login-copy recovery-layout identity page-consistency` — Expected: PASS. Qualquer falha restante que já existia antes desta branch é listada para o usuário, não escondida.
- [ ] **Step 3:** `grep -rn "silk\|Silk\|ClientPortalSurface\|PortalGlassOptics\|LoginForm.module" src tests` — Expected: só `brand-veil.tsx` (prop `silk` de outro componente).
- [ ] **Step 4:** Capturas antes (commit `HEAD` atual) e depois, em 1366×768, 390×844 e 360×640, de: login, esqueci (form + enviado), código por e-mail, 2FA, redefinir (com e sem link), `/verificar`, `/conta` (esqueleto), `/portal/seguranca` (deslogado → login), `/privacidade`. Salvar no scratchpad e mostrar ao usuário para aprovação antes de qualquer commit final/publicação.
