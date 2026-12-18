# Diagnostic Quiz Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Clicking "Conversar sobre meu negócio" opens a 5-question diagnostic quiz whose result is a personalised, rule-built diagnosis sent straight to WhatsApp; the old quiz drawer, lead form and Notion route are removed.

**Architecture:** A pure module (`src/lib/diagnosis.ts`) owns questions, weights, copy in pt/en/es and message building. A native `<dialog>` component renders it. A tiny launcher on the home page intercepts plain clicks on diagnostic links (`a[data-cta-solution="diagnostico"]`, `a[href$="#contact"]`) and lazy-loads the dialog; the links keep working without JS.

**Tech Stack:** Next 16.4.6 (App Router, `next/dynamic`), React client components, CSS Modules, `node --test` via `tsx` for units, Playwright for browser tests.

**Spec:** `docs/superpowers/specs/2026-12-18-diagnostic-quiz-design.md`

## Global Constraints

- Languages: pt, en, es. Diagnosis copy lives in `diagnosis.ts` as `{ pt, en, es }`; fixed UI strings go through `t()` with keys added to `src/lib/translations-en.ts` and `translations-es.ts`.
- No personal data collected, nothing stored, no network call. WhatsApp link via `commercialHref()` from `src/lib/commercial.ts`.
- No price, deadline or "guarantee" wording in any diagnosis copy.
- `widechat` is never `primary`; whenever shown it carries the "Em desenvolvimento" tag.
- Header WhatsApp button and the phone `FloatingCta` are unchanged.
- Motion: spring tokens `--spring-bouncy` / `--spring-snappy` from `src/styles/transitions.css`; closing short, no bounce; clickables already spring via global `SpringPress` (add no per-component scale). Honour real `prefers-reduced-motion` in the dialog CSS (add `src/components/DiagnosticQuiz.module.css` to the exception list in `scripts/postcss-full-motion.cjs`).
- Dialog pattern mirrors the header menu: `showModal()`, `useScrollLock`, `data-lenis-prevent`, focus returns to the opener.

## Review Focus

1. Ctrl/Cmd/Shift/middle-click on a diagnostic CTA must keep opening WhatsApp in a new tab, not the quiz. → Task 2 test `modified clicks keep the WhatsApp link`.
2. If the dialog chunk fails to load, the click must still reach WhatsApp. → Task 2: launcher falls back to `window.open(href)`; test `falls back to the link when the quiz cannot load` (abort the chunk route).
3. Closing mid-quiz and reopening starts over at question 1 (no stale half-answers). → Task 2 test `reopening starts fresh`.
4. 320 px wide phone in Spanish (longest copy): no horizontal overflow, all four options visible without clipping. → Task 2 test `fits a 320px phone in Spanish`.
5. The final "Continuar no WhatsApp" is a real `<a href target="_blank">`, so pop-up blockers cannot swallow it. → Task 2 test asserts tag and `href` starts with `https://wa.me/`.

---

### Task 1: Diagnosis module

**Files:**
- Create: `src/lib/diagnosis.ts`
- Test: `tests/diagnosis.test.mjs`
- Modify: `package.json` (`test:unit`: add `tests/diagnosis.test.mjs`; keep the old file for now, Task 3 removes it)

**Interfaces:**
- Produces:
  - `type Locale = 'pt' | 'en' | 'es'` (import from `@/lib/locale` is client-only; re-declare locally as `DiagnosisLocale`)
  - `type Copy = Record<DiagnosisLocale, string>`
  - `type SolutionId = 'gestao' | 'site' | 'landing' | 'menu' | 'nfc' | 'biolink' | 'widechat'`
  - `const DIAGNOSTIC_QUESTIONS: readonly { id: 'business' | 'blocker' | 'channel' | 'presence' | 'relief'; title: Copy; short: Copy; options: readonly [Copy, Copy, Copy, Copy] }[]` (5 items, order and pt text exactly as the spec's "Perguntas"; `short` is the label used in the WhatsApp list, e.g. "Tipo de negócio", "Onde trava", "Como os clientes chegam", "Presença online", "Resolver primeiro")
  - `const DIAGNOSTIC_SOLUTIONS: Record<SolutionId, { name: Copy; reason: Copy; developing?: true }>` (names match `src/config/solutions.ts`: Controle & Gestão, Site vitrine, Landing page, Cardápio digital, Placa NFC + QR Code, Mini-site / Biolink, WideChat)
  - `type Answers = readonly [number, number, number, number, number]`
  - `function diagnose(answers: Answers, locale: DiagnosisLocale): { primary: SolutionId; secondary: SolutionId | null; text: string }`
  - `function diagnosisMessage(answers: Answers, locale: DiagnosisLocale): string`

Answer indices used below — business: 0 food, 1 appointments, 2 shop/brand, 3 professional services · blocker: 0 no new clients, 1 scattered/no control, 2 offer not understood, 3 service eats time · channel: 0 walk-in, 1 social, 2 referral, 3 Google · presence: 0 has site/menu, 1 social only, 2 barely online, 3 wants better · relief: 0 organise, 1 be found, 2 path to order/contact, 3 save time.

- [ ] **Step 1: Write the failing tests in `tests/diagnosis.test.mjs`**

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diagnose, diagnosisMessage, DIAGNOSTIC_QUESTIONS, DIAGNOSTIC_SOLUTIONS } from '../src/lib/diagnosis.ts';

const all = function* () { for (let i = 0; i < 1024; i++) yield [0, 1, 2, 3, 4].map(k => (i >> (2 * k)) & 3); };

test('five questions with four options each, in three languages', () => {
  assert.equal(DIAGNOSTIC_QUESTIONS.length, 5);
  for (const q of DIAGNOSTIC_QUESTIONS) { assert.equal(q.options.length, 4); for (const c of [q.title, q.short, ...q.options]) for (const l of ['pt', 'en', 'es']) assert.ok(c[l].trim()); }
  assert.equal(DIAGNOSTIC_QUESTIONS[0].title.pt, 'Que tipo de negócio é o seu?');
});

test('clear patterns pick the expected primary solution', () => {
  assert.equal(diagnose([0, 2, 0, 1, 2], 'pt').primary, 'menu');
  assert.equal(diagnose([0, 2, 0, 1, 2], 'pt').secondary, 'nfc');
  assert.equal(diagnose([3, 1, 2, 0, 0], 'pt').primary, 'gestao');
  assert.equal(diagnose([3, 2, 3, 2, 1], 'pt').primary, 'site');
  assert.equal(diagnose([1, 0, 0, 0, 2], 'pt').primary, 'nfc');
});

test('WideChat is never primary and is flagged as in development', () => {
  const r = diagnose([1, 3, 1, 1, 3], 'pt');
  assert.equal(r.primary, 'gestao');
  assert.equal(r.secondary, 'widechat');
  assert.equal(DIAGNOSTIC_SOLUTIONS.widechat.developing, true);
  for (const a of all()) assert.notEqual(diagnose(a, 'pt').primary, 'widechat');
});

test('every combination yields safe, personalised text in every language', () => {
  for (const a of all()) for (const l of ['pt', 'en', 'es']) {
    const r = diagnose(a, l);
    assert.ok(r.text.length > 60);
    assert.doesNotMatch(r.text, /R\$|\bprazo\b|\bpreço\b|\bprice\b|\bprecio\b|garant/i);
    assert.ok(r.text.includes(DIAGNOSTIC_SOLUTIONS[r.primary].name[l]));
    assert.notEqual(r.secondary, r.primary);
  }
  assert.notEqual(diagnose([0, 2, 0, 1, 2], 'pt').text, diagnose([3, 2, 0, 1, 2], 'pt').text); // business type changes the text
});

test('the WhatsApp message carries the diagnosis and all five answers', () => {
  const a = [0, 2, 0, 1, 2];
  const m = diagnosisMessage(a, 'pt');
  assert.ok(m.startsWith('Olá! Fiz o diagnóstico no site da B2WIDE.'));
  assert.ok(m.includes(diagnose(a, 'pt').text));
  DIAGNOSTIC_QUESTIONS.forEach((q, i) => assert.ok(m.includes(`${i + 1}. ${q.short.pt}: ${q.options[a[i]].pt}`)));
  assert.ok(diagnosisMessage(a, 'en').startsWith('Hi! I took the diagnosis on the B2WIDE website.'));
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `node --conditions=react-server --import tsx --test tests/diagnosis.test.mjs`
Expected: FAIL, cannot find module `src/lib/diagnosis.ts`.

- [ ] **Step 3: Implement `src/lib/diagnosis.ts`**

Scoring per spec: each option adds weights to solutions (a table `weights[questionIndex][optionIndex]: Partial<Record<SolutionId, number>>`); highest score is primary, tie order `gestao, site, menu, nfc, landing, biolink, widechat`; if `widechat` wins it is demoted to secondary and `gestao` becomes primary; otherwise secondary is the runner-up only when its score ≥ 0.6 × primary, else `null`. Text = opening sentence from (business, blocker) + primary sentence tied to relief (must contain the primary's `name[locale]`) + optional secondary sentence (WideChat's mentions "em desenvolvimento / in development / en desarrollo"). Message format exactly as the spec's "Mensagem do WhatsApp" block (`Sugestão:` / `Suggestion:` / `Sugerencia:`, `Minhas respostas:` / `My answers:` / `Mis respuestas:`, lines `N. <short>: <option>`), joined with `\n`.

- [ ] **Step 4: Run to verify it passes**

Run: `node --conditions=react-server --import tsx --test tests/diagnosis.test.mjs`
Expected: 5 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/diagnosis.ts tests/diagnosis.test.mjs package.json
git commit -m "feat(quiz): rule-built diagnosis module in pt, en and es"
```

---

### Task 2: Quiz dialog and launcher

**Files:**
- Create: `src/components/DiagnosticQuiz.tsx`, `src/components/DiagnosticQuiz.module.css`, `src/components/DiagnosticQuizLauncher.tsx`
- Modify: `src/app/home-client.tsx` (mount `<DiagnosticQuizLauncher />` once), `src/lib/translations-en.ts`, `src/lib/translations-es.ts`, `scripts/postcss-full-motion.cjs` (exception list)
- Test: `tests/browser/diagnostic-quiz.spec.ts` (replaces `lead-quiz.spec.ts` in Task 3)

**Interfaces:**
- Consumes: `DIAGNOSTIC_QUESTIONS`, `DIAGNOSTIC_SOLUTIONS`, `diagnose`, `diagnosisMessage`, `Answers` (Task 1); `commercialHref`, `diagnosticMessage` (`src/config/solutions.ts`); `useLocale`; `useScrollLock`.
- Produces:
  - `DiagnosticQuiz({ open, onClose }: { open: boolean; onClose: () => void })` — default + named export; resets to question 1 every time `open` turns true.
  - `DiagnosticQuizLauncher()` — client component, no props. Listens (capture) for `click` on `a[data-cta-solution="diagnostico"], a[href$="#contact"]`; ignores clicks with `button !== 0` or `metaKey/ctrlKey/shiftKey/altKey`; otherwise `preventDefault()`, remembers the opener, lazy-imports `DiagnosticQuiz` (`next/dynamic` or `import()`), opens it; if the import rejects, `window.open(link.href, '_blank', 'noopener')` (for `#contact` links, which have no WhatsApp href, use `commercialHref(t(diagnosticMessage))`). Also opens on load / `hashchange` when `location.hash === '#contact'`.
- DOM contract for tests: `<dialog id="diagnostic-quiz" aria-labelledby=…>`; progress `role="progressbar"` with `aria-valuenow`; option buttons inside `role="group"`; step label text `Pergunta N de 5`; result heading `Seu diagnóstico`; final link accessible name `Continuar no WhatsApp`; skip link `Pular e falar direto`; buttons `Voltar`, `Refazer`, close `aria-label="Fechar"`.

UI strings to add (pt → en / es): Pergunta → Question / Pregunta; de → of / de; Voltar → Back / Volver; Pular e falar direto → Skip and talk now / Saltar y hablar ahora; Seu diagnóstico → Your diagnosis / Tu diagnóstico; Continuar no WhatsApp → Continue on WhatsApp / Continuar en WhatsApp; Refazer → Start over / Rehacer; Fechar → Close / Cerrar; Orientação inicial; a equipe confirma com você no WhatsApp. → Initial guidance; the team confirms it with you on WhatsApp. / Orientación inicial; el equipo la confirma contigo por WhatsApp.; Diagnóstico do seu negócio → Your business diagnosis / Diagnóstico de tu negocio (dialog title). Check each key with `grep` first: a duplicate key is a type error.

- [ ] **Step 1: Write the failing browser tests in `tests/browser/diagnostic-quiz.spec.ts`**

Tests (Playwright, home page `/`, dismiss the cookie banner with "Recusar" first):
- `hero CTA opens the quiz and the result goes to WhatsApp`: click hero `[data-cta-section="hero"]` → `#diagnostic-quiz` visible, `Pergunta 1 de 5`; answer `[0, 2, 0, 1, 2]` by clicking the option buttons by index → heading `Seu diagnóstico` visible, text contains `Cardápio digital`; link `Continuar no WhatsApp` is an `a` with `target="_blank"` and `href` starting `https://wa.me/`, and its decoded `text` param contains `1. Tipo de negócio:`.
- `comparison and final CTAs open it too`: same open check for `[data-cta-section="comparacao"]` and `[data-cta-section="cta-final"]` (scroll into view first).
- `back keeps answers and is disabled on the first question`: on Q1 `Voltar` disabled; answer Q1, Back → Q1 option 0 has `aria-pressed="true"`.
- `skip goes straight to WhatsApp`: `Pular e falar direto` is an `a` whose `href` is `commercialHref` of the default diagnostic message.
- `reopening starts fresh`: answer 2 questions, close with `Fechar`, reopen → `Pergunta 1 de 5`; focus returned to the hero CTA after closing.
- `Escape closes and the page scroll is locked while open`: `scrollY` unchanged after `mouse.wheel` while open; Escape → dialog not open.
- `modified clicks keep the WhatsApp link`: Ctrl+click hero CTA → dialog stays closed (assert `#diagnostic-quiz` not open; a popup event is acceptable).
- `falls back to the link when the quiz cannot load`: `page.route('**/DiagnosticQuiz*', r => r.abort())` (match the chunk by name in dev; if chunk names are hashed, abort `**/_next/static/chunks/**` after page load) → click hero CTA → a popup to `wa.me` opens.
- `/#contact opens the quiz`.
- `fits a 320px phone in Spanish`: viewport 320×640, `localStorage['b2wide-language']='es'` → open, `document.documentElement.scrollWidth <= 320` and dialog `scrollWidth <= clientWidth`; all four options `toBeInViewport()` after scrolling the dialog body if needed.

- [ ] **Step 2: Run to verify they fail**

Run: `PLAYWRIGHT_PORT=3000 PLAYWRIGHT_REUSE_SERVER=true npx playwright test tests/browser/diagnostic-quiz.spec.ts` (reuses the dev server already on :3000)
Expected: FAIL, `#diagnostic-quiz` not found.

- [ ] **Step 3: Implement `DiagnosticQuiz.tsx` + `DiagnosticQuiz.module.css`**

Native `<dialog>` with `showModal()` when `open`, `useScrollLock(open)`, `data-lenis-prevent`, `onCancel` → `onClose`, backdrop click → `onClose`; on close the launcher restores focus. State: `step` (0–5) and `answers: number[]`; picking an option stores it and advances; step 5 renders the result from `diagnose(answers as Answers, locale)` and the link `commercialHref(diagnosisMessage(answers as Answers, locale))`. Focus the question/result heading (`tabIndex={-1}`) on each step change. Keys 1–4 / A–D choose on the current question. Look: header dark glass (`rgb(12 14 20 / 72%)` + blur, 1 px light border), pink for the current progress segment and the primary action, lime disc for the solution markers, "Em desenvolvimento" pill reused visually from `ManagementPreview` `.devTag` for WideChat. Phones (≤767 px): bottom sheet, full width, rounded top, max-height `92dvh`, body scrolls; desktop: centred panel `min(560px, 100% - 48px)`. Open: sheet/panel from `translateY(24px) scale(.96)` on `900ms var(--spring-bouncy)`; step change: content `menuRowIn`-style rise on `--spring-snappy`; close 160 ms ease-in. Reduced-motion block disables transforms.

- [ ] **Step 4: Implement `DiagnosticQuizLauncher.tsx`, mount it in `home-client.tsx`, add translation keys, add the CSS file to the postcss exception list**

- [ ] **Step 5: Run the browser tests and the typecheck**

Run: `PLAYWRIGHT_PORT=3000 PLAYWRIGHT_REUSE_SERVER=true npx playwright test tests/browser/diagnostic-quiz.spec.ts` → all pass.
Run: `npx tsc --noEmit -p .` → no output.

- [ ] **Step 6: Visual check**

Screenshots at 390×844 and 1440×900: question screen and result screen; confirm with your own eyes nothing is clipped and the sheet sits above the home indicator.

- [ ] **Step 7: Commit**

```bash
git add src/components/DiagnosticQuiz.tsx src/components/DiagnosticQuiz.module.css src/components/DiagnosticQuizLauncher.tsx src/app/home-client.tsx src/lib/translations-en.ts src/lib/translations-es.ts scripts/postcss-full-motion.cjs tests/browser/diagnostic-quiz.spec.ts
git commit -m "feat(quiz): diagnostic quiz opens from the CTA and ends on WhatsApp"
```

---

### Task 3: Remove the old quiz

**Files:**
- Modify: `src/components/sections/CTAFinal.tsx` (drop the drawer, `ContactForm` import, `quizOpen` state and `#contact` hash effect; the CTA button stays), `src/components/sections/Sections.module.css` (drop `.quizDrawer`, `.quizHandle`, `.quizPanel` rules), `src/components/sections/Refactor.module.css` (drop quiz-only classes; `ProofStrip.tsx` still uses this file — keep its classes), `src/proxy.ts` (remove `'/api/contact'` from `ORIGIN_PROTECTED`), `package.json` (`test:unit`: remove `tests/quiz-recommendation.test.mjs`), `src/lib/translations-*.ts` (remove keys used only by the old quiz — only if a grep shows no other use)
- Delete: `src/components/sections/ContactForm.tsx`, `src/lib/lead-quiz.ts`, `src/lib/quiz-recommendation.ts`, `src/app/api/contact/` (whole folder), `tests/quiz-recommendation.test.mjs`, `tests/browser/lead-quiz.spec.ts`
- Modify tests: `tests/browser/landing-experience.spec.ts` (remove the drawer/form assertions at lines ~23 and ~137–162; `#plans` "Agendar conversa" → `#contact` still valid, now it opens the dialog: assert `#diagnostic-quiz` opens), `tests/browser/scroll-layout.spec.ts` (~45), `tests/browser/performance-lifecycle.spec.ts` (~41, ~54: these measured the drawer; delete those checks), `tests/browser/design.spec.ts`, `landing-refinement.spec.ts`, `performance.spec.ts` (they assert `#contact` count 0 on other pages; keep, still true)

**Interfaces:**
- Consumes: the launcher from Task 2 now owns `#contact`.
- Produces: no remaining reference to `ContactForm`, `LEAD_QUESTIONS`, `recommendQuizSolution`, `QUIZ_SOLUTIONS`, `/api/contact`.

- [ ] **Step 1: Delete and edit the files above**

- [ ] **Step 2: Verify no dangling references**

Run: `grep -rn "ContactForm\|LEAD_QUESTIONS\|recommendQuizSolution\|QUIZ_SOLUTIONS\|api/contact\|quiz-panel\|quizDrawer" src tests scripts package.json`
Expected: no output.

- [ ] **Step 3: Run everything**

Run: `npx tsc --noEmit -p .` → no output.
Run: `npm run test:unit` → all pass.
Run: `PLAYWRIGHT_PORT=3000 PLAYWRIGHT_REUSE_SERVER=true npx playwright test tests/browser/diagnostic-quiz.spec.ts tests/browser/landing-experience.spec.ts tests/browser/scroll-layout.spec.ts tests/browser/performance-lifecycle.spec.ts` → all pass (report any failure that predates this work with its output instead of hiding it).
Run: `npx next build` → succeeds.

- [ ] **Step 4: Commit**

```bash
git add -A src/components/sections/CTAFinal.tsx src/components/sections/Sections.module.css src/components/sections/Refactor.module.css src/proxy.ts package.json src/lib/translations-en.ts src/lib/translations-es.ts src/components/sections/ContactForm.tsx src/lib/lead-quiz.ts src/lib/quiz-recommendation.ts src/app/api/contact tests/quiz-recommendation.test.mjs tests/browser
git commit -m "chore(quiz): remove the old quiz drawer, lead form and Notion contact route"
```
