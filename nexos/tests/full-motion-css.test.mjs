// Product policy: the site ignores prefers-reduced-motion (many weak PCs ship with
// Windows animation effects off and would otherwise get a static page).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import postcss from 'postcss';
import config from '../postcss.config.js';

const require = createRequire(import.meta.url);

test('configured CSS pipeline ignores reduced motion and keeps responsive rules and forced colors', async () => {
  const plugins = Object.entries(config.plugins).map(([name, options]) => require(name)(options));
  const result = await postcss(plugins).process(`
    @media (max-width: 767px) { .card { width: 100%; } }
    @media (prefers-reduced-motion: reduce) { .card { animation: none !important; } }
    @media (min-width: 768px) and (prefers-reduced-motion: no-preference) { .card { animation: drift 4s infinite; } }
    @media (forced-colors: active) { .card { color: CanvasText; } }
    @media (max-width: 500px) { @media(prefers-reduced-motion:reduce) { .card { transform: none; } } }
  `, { from: undefined });
  assert.doesNotMatch(result.css, /prefers-reduced-motion/);
  assert.doesNotMatch(result.css, /animation: none|transform: none/);
  assert.match(result.css, /animation: drift 4s infinite/);
  assert.match(result.css, /\(max-width: 767px\)/);
  assert.match(result.css, /\(forced-colors: active\)/);
});

test('scripts read the motion preference only through the central policy', () => {
  const src = new URL('../src/', import.meta.url);
  // The diagnostics panel reports the visitor's real preference on purpose.
  const allowed = new Set(['lib/motion-policy.ts', 'components/MotionDiagnostics.tsx']);
  const offenders = readdirSync(src, { recursive: true }).map(file => file.replaceAll('\\', '/'))
    .filter(file => /\.(tsx?|jsx?)$/.test(file) && !file.includes('.generated.') && !allowed.has(file))
    .filter(file => {
      const code = readFileSync(new URL(file, src), 'utf8');
      return /(?<!motion)matchMedia\(\s*['"`][^'"`]*prefers-reduced-motion/i.test(code)
        || /matchMedia\(query\)[\s\S]*prefers-reduced-motion|prefers-reduced-motion[\s\S]*[^n]matchMedia\(query\)/.test(code)
        || /useReducedMotion[^\n]*from ['"](motion|framer-motion)/.test(code);
    });
  assert.deepEqual(offenders, []);
});
