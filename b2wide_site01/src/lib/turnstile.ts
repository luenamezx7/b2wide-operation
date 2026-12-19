import 'server-only';
// ============================================================
// B2WIDE — Cloudflare Turnstile (proteção anti-bot)
// Docs: https://developers.cloudflare.com/turnstile/
// Site Key: NEXT_PUBLIC_TURNSTILE_SITE_KEY (exposto no client)
// Secret: TURNSTILE_SECRET_KEY (server-only)
//
// Nota: Tokens Turnstile são de uso único. No fluxo de auth,
// o token é validado pelo Supabase (não aqui). Em outros fluxos
// (contato), a validação é feita no servidor.
// ============================================================

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function getTurnstileSiteKey(): string {
  // Destructuring intentionally reads runtime env instead of Next's build-time
  // replacement of direct process.env.NEXT_PUBLIC_* references.
  const { NEXT_PUBLIC_TURNSTILE_SITE_KEY } = process.env;
  return NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || '';
}

export function isTurnstileConfigured(): boolean {
  return !!(process.env.TURNSTILE_SECRET_KEY?.trim() && getTurnstileSiteKey());
}

export function isTurnstileEnforced(): boolean {
   // Produção exige anti-bot por padrão; falha fechada sem configuração.
  if (process.env.TURNSTILE_ENFORCED === "true") return true;
  if (process.env.TURNSTILE_ENFORCED === "false") return false;
   // Em desenvolvimento, exige quando há secret configurado.
  return process.env.NODE_ENV === 'production' || !!process.env.TURNSTILE_SECRET_KEY;
}

export interface TurnstileVerifyResult {
  success: boolean;
  "error-codes"?: string[];
  challenge_ts?: string;
  hostname?: string;
  action?: string;
  cdata?: string;
}

export async function verifyTurnstileToken(token: string, remoteIp?: string): Promise<TurnstileVerifyResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) throw new Error("TURNSTILE_SECRET_KEY não configurado");

  const form = new URLSearchParams();
  form.append("secret", secret);
  form.append("response", token);
  if (remoteIp) form.append("remoteip", remoteIp);

  const res = await fetch(VERIFY_URL, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) return { success: false };
  const data = (await res.json()) as TurnstileVerifyResult;
  const site = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (data.success && site && data.hostname !== new URL(site).hostname) return { success: false };
  return data;
}
