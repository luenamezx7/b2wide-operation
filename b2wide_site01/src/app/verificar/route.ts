import { NextRequest, NextResponse } from 'next/server';
import { getTurnstileSiteKey, isTurnstileConfigured } from '@/lib/turnstile';
import { CHALLENGE_TTL, createEntryToken, ENTRY_ACTION, entryCookies, entryReturnPath, readEntryToken, siteEntryEnforced } from '@/lib/site-entry';
import { trustedClientAddress } from '@/lib/rate-limit';
import { LOGO_PATH, LOGO_VIEWBOX } from '@/lib/brand-logo-paths';

export const dynamic = 'force-dynamic';
const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
const scriptValue = (value: string) => JSON.stringify(value).replaceAll('<', '\\u003c');

/**
 * Mesmo visual da folha de acesso (src/components/auth/AuthShell.module.css), em CSS
 * avulso: este documento não carrega o app. Sem fonte web: a verificação não baixa
 * nada além do fundo e do logo.
 */
const ENTRY_CSS = `
*{box-sizing:border-box}
html,body{height:100%;margin:0}
body{overflow:hidden;background:#050507;color:#f4f4f6;color-scheme:dark;font:15px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
.backdrop{position:fixed;inset:0;z-index:-1;overflow:hidden;background:#141414}
.backdrop img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgb(3 6 12/70%) 0%,rgb(3 6 12/40%) 42%,rgb(0 0 0/30%) 62%,rgb(0 0 0/62%) 82%,#000 100%)}
.backdrop::after{content:"";position:absolute;inset:0;background-image:url(/media/hero-grain.png);opacity:.05;mix-blend-mode:overlay}
main{position:fixed;top:max(56px,14vh);bottom:0;left:50%;translate:-50% 0;display:flex;flex-direction:column;width:min(100%,440px);padding:32px 32px calc(24px + env(safe-area-inset-bottom));overflow-y:auto;overscroll-behavior:contain;border:1px solid rgb(255 255 255/14%);border-bottom:0;border-radius:28px 28px 0 0;background:rgb(14 14 18/48%);-webkit-backdrop-filter:blur(22px) saturate(1.2);backdrop-filter:blur(22px) saturate(1.2);box-shadow:0 -24px 64px rgb(0 0 0/40%)}
.logo{display:block;align-self:flex-start;width:auto;height:28px;margin:0 0 28px}
h1{margin:0 0 8px;font-size:clamp(24px,2.4vw,28px);font-weight:650;line-height:1.15;letter-spacing:-.02em;color:#fff;text-wrap:balance}
p{margin:0;color:#c4c4cc;text-wrap:pretty}
#challenge{min-height:70px;margin:24px 0 16px}
#status{min-height:46px;font-size:14px}
button{display:inline-flex;align-items:center;justify-content:center;width:100%;height:48px;margin-top:8px;padding:0 22px;border:0;border-radius:999px;background:#22a7ff;color:#fff;font:600 15px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;cursor:pointer;transition:filter 160ms ease}
button:hover{filter:brightness(1.08)}
button:focus-visible{outline:2px solid #6dc5ff;outline-offset:3px}
[hidden]{display:none!important}
small{display:block;margin-top:auto;padding-top:24px;font-size:12px;line-height:1.5;color:#a9a9b3;text-align:center}
@media (max-width:767px){main{top:22vh;padding:24px 20px calc(20px + env(safe-area-inset-bottom));border-inline:0;border-radius:24px 24px 0 0}}
@media (max-height:520px){main{top:16px}}
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){main{background:rgb(14 14 18/92%)}}
@media (prefers-reduced-transparency:reduce){main{background:rgb(14 14 18/92%);-webkit-backdrop-filter:none;backdrop-filter:none}}
@media (forced-colors:active){.backdrop{display:none}main{border:1px solid CanvasText;border-bottom:0;background:Canvas}button{border:1px solid ButtonText}}
`;

/** Standalone document: no application layout, hydration or home content; only the backdrop and logo. */
export function GET(req: NextRequest) {
  const next = entryReturnPath(req.nextUrl.searchParams.get('next'));
  const names = entryCookies(req.url);
  const userAgent = req.headers.get('user-agent') || '';
  // O address tem de ser o MESMO na emissao e na leitura do token, senao o
  // vinculo de rede diverge e o token e rejeitado.
  const address = trustedClientAddress(req.headers);
  if (!siteEntryEnforced() || readEntryToken(req.cookies.get(names.clearance)?.value, 'clearance', userAgent, Date.now(), address)) {
    const response = NextResponse.redirect(new URL(next, req.url), 303);
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  }
  const nonce = req.headers.get('x-nonce') || '';
  let challenge: ReturnType<typeof createEntryToken> | undefined;
  if (isTurnstileConfigured()) {
    try { challenge = createEntryToken('challenge', userAgent, Date.now(), address); } catch { /* Fail closed. */ }
  }
  const available = Boolean(challenge);
  const script = challenge ? `<script nonce="${escape(nonce)}">
    const status = document.getElementById('status');
    const retry = document.getElementById('retry');
    let submitting = false;
    function failure(message) { submitting = false; status.textContent = message; retry.hidden = false; }
    retry.addEventListener('click', () => location.reload());
    window.b2wideEntryReady = function () {
      window.turnstile.render('#challenge', {
        sitekey: ${scriptValue(getTurnstileSiteKey())}, theme: 'dark', size: 'flexible', language: 'pt-br',
        appearance: 'always', action: ${scriptValue(ENTRY_ACTION)}, cData: ${scriptValue(challenge.claims.nonce)},
        callback: async function (token) {
          if (submitting) return;
          submitting = true; retry.hidden = true; status.textContent = 'Confirmando a verificação…';
          try {
            const response = await fetch('/api/security/entry', { method: 'POST', credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, next: ${scriptValue(next)} }) });
            const result = await response.json();
            if (!response.ok) { failure(result.error || 'Tente verificar novamente.'); return; }
            status.textContent = 'Verificação concluída. Abrindo o site…';
            location.replace(result.redirectTo + (result.redirectTo.includes('#') ? '' : location.hash));
          } catch { failure('Não foi possível conectar. Tente novamente.'); }
        },
        'error-callback': function () { failure('A verificação não carregou. Confira sua conexão e tente novamente.'); },
        'expired-callback': function () { failure('A verificação expirou. Tente novamente.'); },
        'timeout-callback': function () { failure('A verificação expirou. Tente novamente.'); }
      });
    };
    const timeout = setTimeout(() => { if (!window.turnstile) failure('A verificação não carregou. Confira sua conexão e tente novamente.'); }, 15000);
    </script><script nonce="${escape(nonce)}" src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=b2wideEntryReady&amp;render=explicit" async defer></script>` : '';
  const response = new NextResponse(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="color-scheme" content="dark"><title>Verificação de segurança | B2WIDE</title><link rel="icon" href="/favicon.png"><style>${ENTRY_CSS}</style></head><body><div class="backdrop" data-auth-backdrop aria-hidden="true"><picture><source media="(max-width: 767px)" srcset="/media/auth-landscape-mobile.webp" type="image/webp"><source srcset="/media/auth-landscape-1600.webp 1600w, /media/auth-landscape-2560.webp 2560w" sizes="100vw" type="image/webp"><img src="/media/auth-landscape-1600.webp" alt="" width="1600" height="893" fetchpriority="high" decoding="async"></picture><div class="shade"></div></div><main><svg class="logo" viewBox="${LOGO_VIEWBOX}" role="img" aria-label="b2wide"><path fill="currentColor" d="${LOGO_PATH}"/></svg><h1>Verificação de segurança</h1><p>Confirme que você é uma pessoa para acessar o site.</p><div id="challenge" aria-label="Verificação Cloudflare Turnstile"></div><p id="status" role="status" aria-live="polite">${available ? 'Conclua a verificação abaixo para continuar.' : 'A verificação está temporariamente indisponível. Tente novamente em instantes.'}</p><button id="retry" type="button" hidden>Tentar novamente</button><noscript><p>Ative o JavaScript para concluir a verificação de segurança.</p></noscript><small>O site será carregado após a confirmação da Cloudflare.</small></main>${script}</body></html>`, {
    status: available ? 200 : 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' },
  });
  if (challenge) response.cookies.set(names.challenge, challenge.token, { httpOnly: true, secure: names.secure, sameSite: 'lax', path: '/', maxAge: CHALLENGE_TTL });
  return response;
}
