'use client';

import { MetallicButton } from './ui/metallic-button';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { usePrefersReducedMotion as useReducedMotion } from '@/lib/use-prefers-reduced-motion';
import { Cookie, X, ShieldCheck } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { useScrollLock } from './useScrollLock';
import { useLocale } from '@/lib/locale';
import styles from './CookieConsent.module.css';

// ============================================================
// B2WIDE — Consentimento de Cookies (LGPD)
// - Banner inferior (sem body lock: não bloqueia navegação)
// - Central de preferências em modal
//   com backdrop, body lock, ESC e scroll isolado
// - Persistência: localStorage `b2wide-cookie-consent-v1` (12 meses)
// - Categorias: necessary (sempre on) + functional + analytics + marketing
// - Hook de gating: window.__b2wideConsent + evento `b2wide:consent-updated`
//   (use para só carregar GA4/pixels após aceite de analytics/marketing)
// ============================================================

export const COOKIE_CONSENT_KEY = 'b2wide-cookie-consent-v1';
export const OPEN_PREFS_EVENT = 'b2wide:open-cookie-preferences';
export const CONSENT_UPDATED_EVENT = 'b2wide:consent-updated';

export interface CookieConsent {
  necessary: true;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
}

const DEFAULT_CONSENT: CookieConsent = {
  necessary: true,
  functional: false,
  analytics: false,
  marketing: false,
  updatedAt: '',
};

function readStoredConsent(): CookieConsent | null {
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsent>;
    return {
      necessary: true,
      functional: !!parsed.functional,
      analytics: !!parsed.analytics,
      marketing: !!parsed.marketing,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return null;
  }
}

function persistConsent(value: Omit<CookieConsent, 'necessary' | 'updatedAt'>): CookieConsent {
  const next: CookieConsent = {
    necessary: true,
    ...value,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(next));
  } catch {
    /* storage indisponível (privado) — mantém só em memória */
  }
  try {
    (window as unknown as { __b2wideConsent?: CookieConsent }).__b2wideConsent = next;
    window.dispatchEvent(new CustomEvent<CookieConsent>(CONSENT_UPDATED_EVENT, { detail: next }));
  } catch {
    /* silencioso */
  }
  return next;
}

interface CookieConsentContextValue {
  consent: CookieConsent;
  hasDecided: boolean;
  openPreferences: () => void;
  acceptAll: () => void;
  rejectAll: () => void;
  saveCustom: (value: Omit<CookieConsent, 'necessary' | 'updatedAt'>) => void;
}

const CookieConsentContext = createContext<CookieConsentContextValue | null>(null);

export function useCookieConsent(): CookieConsentContextValue {
  const ctx = useContext(CookieConsentContext);
  if (!ctx) throw new Error('useCookieConsent deve ser usado dentro de <CookieConsentProvider>');
  return ctx;
}

/** Abre a central de preferências de qualquer lugar (ex.: rodapé). */
export function openCookiePreferences(): void {
  window.dispatchEvent(new CustomEvent(OPEN_PREFS_EVENT));
}

const FLUID_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface CategoryDef {
  key: 'functional' | 'analytics' | 'marketing';
  title: string;
  description: string;
}

const CATEGORIES: CategoryDef[] = [
  {
    key: 'functional',
    title: 'Funcionais',
    description: 'Lembram preferências de UX (ex.: suavidade de scroll). Sem eles, o site funciona com padrões.',
  },
  {
    key: 'analytics',
    title: 'Analytics',
    description: 'Medição anônima de visitas para melhorar conteúdo. Hoje desligado por padrão; só roda após aceite.',
  },
  {
    key: 'marketing',
    title: 'Marketing',
    description: 'Pixels de remarketing/campanhas. Hoje desligado por padrão; só roda após aceite.',
  },
];

export function CookieConsentProvider({ children }: { children: ReactNode }) {
  const { t } = useLocale();
  // Hidratação sem setState em effect: lazy init lê o localStorage no 1º render client.
  // (SSR retorna defaults; o client corrige na hidratação — sem cascading renders.)
  const [storedInitial] = useState<CookieConsent | null>(() => {
    if (typeof window === 'undefined') return null;
    return readStoredConsent();
  });
  const [consent, setConsent] = useState<CookieConsent>(storedInitial ?? DEFAULT_CONSENT);
  const [hasDecided, setHasDecided] = useState<boolean>(storedInitial !== null);
  const [bannerVisible, setBannerVisible] = useState<boolean>(false);
  const bannerRef = useRef<HTMLDivElement>(null);
  const [prefsOpen, setPrefsOpen] = useState<boolean>(false);
  const [draft, setDraft] = useState({
    functional: storedInitial?.functional ?? false,
    analytics: storedInitial?.analytics ?? false,
    marketing: storedInitial?.marketing ?? false,
  });
  const reduce = useReducedMotion() ?? false;
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // Expõe gating global para o consentimento já salvo (só sistema externo, sem setState)
  useEffect(() => {
    if (!storedInitial) return;
    try {
      (window as unknown as { __b2wideConsent?: CookieConsent }).__b2wideConsent = storedInitial;
    } catch {
      /* silencioso */
    }
  }, [storedInitial]);

  // Banner com delay (setState dentro de timeout = subscription, permitido)
  useEffect(() => {
    if (storedInitial) return;
    // Never over the opening presentation: wait for it to close, then a beat.
    let t = 0;
    const schedule = () => {
      window.clearTimeout(t);
      if (document.querySelector('dialog[data-presentation][open]')) return;
      t = window.setTimeout(() => setBannerVisible(true), 900);
    };
    document.addEventListener('b2wide-entry-change', schedule);
    schedule();
    return () => { window.clearTimeout(t); document.removeEventListener('b2wide-entry-change', schedule); };
  }, [storedInitial]);

  const acceptAll = useCallback(() => {
    const next = persistConsent({ functional: true, analytics: true, marketing: true });
    setConsent(next);
    setHasDecided(true);
    setBannerVisible(false);
    setPrefsOpen(false);
  }, []);

  const rejectAll = useCallback(() => {
    const next = persistConsent({ functional: false, analytics: false, marketing: false });
    setConsent(next);
    setHasDecided(true);
    setBannerVisible(false);
    setPrefsOpen(false);
  }, []);

  const saveCustom = useCallback((value: Omit<CookieConsent, 'necessary' | 'updatedAt'>) => {
    const next = persistConsent(value);
    setConsent(next);
    setHasDecided(true);
    setBannerVisible(false);
    setPrefsOpen(false);
  }, []);

  const openPreferences = useCallback(() => {
    setDraft({
      functional: consent.functional,
      analytics: consent.analytics,
      marketing: consent.marketing,
    });
    setPrefsOpen(true);
  }, [consent]);

  // Evento global para o rodapé/páginas abrirem a central
  useEffect(() => {
    const onOpen = () => openPreferences();
    window.addEventListener(OPEN_PREFS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_PREFS_EVENT, onOpen);
  }, [openPreferences]);

  // ESC fecha a central
  useEffect(() => {
    if (!prefsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPrefsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [prefsOpen]);

  // Reserve the actual banner height so bottom-page controls can scroll clear of it.
  useEffect(() => {
    const banner = bannerRef.current;
    if (!banner || hasDecided || !bannerVisible || prefsOpen) return;
    const root = document.documentElement;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const space = `${banner.offsetHeight + 16}px`;
      if (root.style.getPropertyValue('--cookie-banner-space') !== space) {
        root.style.setProperty('--cookie-banner-space', space);
      }
    };
    // Updating layout inside ResizeObserver can trigger a notification loop in Safari.
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const observer = new ResizeObserver(schedule);
    observer.observe(banner);
    measure();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); root.style.removeProperty('--cookie-banner-space'); };
  }, [hasDecided, bannerVisible, prefsOpen]);

  // Trava real SÓ na central (modal). O banner nunca trava o scroll.
  useScrollLock(prefsOpen);

  const value = useMemo<CookieConsentContextValue>(
    () => ({ consent, hasDecided, openPreferences, acceptAll, rejectAll, saveCustom }),
    [consent, hasDecided, openPreferences, acceptAll, rejectAll, saveCustom],
  );

  const toggleDraft = (key: keyof typeof draft) =>
    setDraft((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <CookieConsentContext.Provider value={value}>
      {children}

      {/* ——— Banner LGPD (bottom, sem bloqueio) ——— */}
      <AnimatePresence>
        {!hasDecided && bannerVisible && !prefsOpen && (
          <motion.div
            key="cookie-banner"
            ref={bannerRef}
            role="dialog"
            aria-live="polite"
            aria-label={t('Aviso de cookies')}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.45, ease: FLUID_EASE }}
            className={`${styles.banner} pointer-events-none fixed inset-x-0 bottom-0 z-[65] px-4 pb-4 md:px-6 md:pb-6`}
          >
            <div
              className={`${styles.bannerPanel} pointer-events-auto mx-auto flex w-full max-w-3xl flex-col gap-4 rounded-2xl border p-5 shadow-[0_12px_40px_rgba(0,0,0,0.12)] md:flex-row md:items-center md:gap-5 md:p-6 ${
                isDark ? 'border-white/15 bg-black/95' : 'border-ink/15 bg-canvas/95'
              }`}
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span
                  className="hidden h-10 w-10 shrink-0 place-items-center rounded-xl border border-[var(--brand-choice)]/30 bg-[var(--brand-choice)]/10 text-[color:var(--brand-choice)] sm:grid"
                  aria-hidden="true"
                >
                  <Cookie size={17} strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <p className={`text-sm font-semibold leading-snug ${isDark ? 'text-white' : 'text-ink'}`}>
                    {t("Usamos cookies — você escolhe")}
                  </p>
                  <p className={`mt-1 text-[13px] leading-relaxed ${isDark ? 'text-white/70' : 'text-ink/70'}`}>
                    <span className={styles.detail}>{t("Só o essencial roda por padrão. Analytics e marketing ficam desligados até você aceitar.")}{' '}</span>
                    <Link href="/cookies" className={`${styles.policyLink} underline underline-offset-2 hover:opacity-80`}>
                      {t("Política de Cookies")}
                    </Link>
                  </p>
                </div>
              </div>
              <div className="grid shrink-0 grid-cols-3 gap-2 sm:flex sm:flex-row md:flex-col lg:flex-row">
                <button
                  type="button"
                  onClick={rejectAll}
                  className={`min-h-11 rounded-xl border px-2 py-2.5 text-xs font-semibold transition sm:px-4 ${
                    isDark
                      ? 'border-white/15 bg-white/[0.08] text-white/80 hover:bg-white/15 hover:text-white'
                      : 'border-ink/15 bg-ink/[0.06] text-ink/70 hover:bg-ink/12 hover:text-ink'
                  }`}
                >
                  {t("Recusar")}
                </button>
                <button
                  type="button"
                  onClick={openPreferences}
                  className={`min-h-11 rounded-xl border px-2 py-2.5 text-xs font-semibold transition sm:px-4 ${
                    isDark
                      ? 'border-white/15 bg-white/[0.08] text-white/80 hover:bg-white/15 hover:text-white'
                      : 'border-ink/15 bg-ink/[0.06] text-ink/70 hover:bg-ink/12 hover:text-ink'
                  }`}
                >
                  {t("Personalizar")}
                </button>
                <MetallicButton
                  type="button"
                  onClick={acceptAll}
                  className="min-h-11 px-2 py-2.5 text-xs sm:px-4"
                >
                  {t("Aceitar tudo")}
                </MetallicButton>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ——— Central de preferências ——— */}
      <AnimatePresence>
        {prefsOpen && (
          <>
            <motion.div
              key="cookie-prefs-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: FLUID_EASE }}
              className={`fixed inset-0 z-[70] backdrop-blur-[8px] ${isDark ? 'bg-black/60' : 'bg-black/30'}`}
              onClick={() => setPrefsOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              key="cookie-prefs-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="cookie-prefs-title"
              aria-describedby="cookie-prefs-description"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 32, scale: 0.98 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.98 }}
              transition={{ duration: 0.45, ease: FLUID_EASE }}
              className={`${styles.preferences} fixed inset-x-0 bottom-0 z-[71] mx-auto flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[24px] border shadow-[0_24px_80px_rgba(0,0,0,0.6)] backdrop-blur-[20px] will-change-transform md:inset-0 md:m-auto md:h-fit md:max-h-[88dvh] md:w-[min(520px,calc(100vw-2rem))] md:rounded-3xl ${
                isDark ? 'border-white/15 bg-black/95' : 'border-ink/15 bg-canvas/95'
              }`}
            >
              <div
                className={`relative flex items-start justify-between gap-4 border-b px-6 py-5 ${isDark ? 'border-white/10' : 'border-ink/10'}`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[var(--brand-choice)]/30 bg-[var(--brand-choice)]/10 text-[color:var(--brand-choice)]"
                    aria-hidden="true"
                  >
                    <Cookie size={17} strokeWidth={2} />
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`font-mono text-[11px] uppercase tracking-[0.18em] ${isDark ? 'text-white/40' : 'text-ink/40'}`}
                    >
                      {t("B2WIDE · Privacidade")}
                    </p>
                    <h2
                      id="cookie-prefs-title"
                      className={`font-display text-lg font-bold tracking-tight ${isDark ? 'text-white' : 'text-ink'}`}
                    >
                      {t("Preferências de cookies")}
                    </h2>
                    <p id="cookie-prefs-description" className={`mt-1 text-xs ${isDark ? 'text-white/60' : 'text-ink/60'}`}>
                      {t("Gerencie quais categorias de cookies podem ser usadas. Cookies essenciais são sempre ativos.")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPrefsOpen(false)}
                  aria-label={t('Fechar preferências de cookies')}
                  className={`${styles.close} grid h-9 w-9 shrink-0 place-items-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 ${
                    isDark
                      ? 'border-white/10 bg-white/[0.06] text-white/70 hover:bg-white/10 hover:text-white focus-visible:ring-white/30'
                      : 'border-ink/10 bg-ink/[0.04] text-ink/60 hover:bg-ink/10 hover:text-ink focus-visible:ring-ink/20'
                  }`}
                >
                  <X size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              <div
                data-lenis-prevent
                className={`${styles.preferencesBody} relative flex-1 touch-pan-y space-y-3 overflow-y-auto overscroll-contain px-6 py-6`}
                style={{ overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }}
              >
                {/* Necessários — sempre ativos */}
                <div
                  className={`flex items-center justify-between gap-4 rounded-xl border p-4 ${isDark ? 'border-white/15 bg-white/[0.05]' : 'border-ink/15 bg-ink/[0.05]'}`}
                >
                  <div>
                    <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-ink'}`}>
                      {t("Estritamente necessários")}
                    </p>
                    <p className={`mt-1 text-xs leading-relaxed ${isDark ? 'text-white/55' : 'text-ink/55'}`}>
                      {t("Tema e sua escolha de cookies. Sempre ativos.")}
                    </p>
                  </div>
                  <span
                    className="shrink-0 rounded-full bg-[var(--brand-lime)]/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--brand-lime)]"
                    aria-label={t('Sempre ativos')}
                  >
                    {t("Sempre on")}
                  </span>
                </div>

                {CATEGORIES.map((cat) => {
                  const on = draft[cat.key];
                  return (
                    <div
                      key={cat.key}
                      className={`flex items-center justify-between gap-4 rounded-xl border p-4 ${isDark ? 'border-white/15 bg-white/[0.05]' : 'border-ink/15 bg-ink/[0.05]'}`}
                    >
                      <div className="min-w-0">
                        <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-ink'}`}>{t(cat.title)}</p>
                        <p className={`mt-1 text-xs leading-relaxed ${isDark ? 'text-white/55' : 'text-ink/55'}`}>
                          {t(cat.description)}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={on}
                        aria-label={`${t(cat.title)}: ${t(on ? 'ativado' : 'desativado')}`}
                        onClick={() => toggleDraft(cat.key)}
                        className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-choice)]/60 ${
                          on ? 'border-[var(--brand-choice)] bg-[var(--brand-choice)]' : isDark ? 'border-white/15 bg-white/10' : 'border-ink/15 bg-ink/10'
                        }`}
                        id={`cookie-switch-${cat.key}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-white shadow transition-all duration-300 ${
                            on ? 'left-[22px]' : 'left-[3px]'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}

                <p className={`text-[11px] leading-relaxed ${isDark ? 'text-white/50' : 'text-ink/50'}`}>
                  {t("Detalhes em")} <Link href="/cookies" className="underline underline-offset-2">/cookies</Link>{t(". Sua escolha vale por 12 meses e pode ser alterada no rodapé em “Gerenciar cookies”.")}
                </p>
              </div>

              <div
                className={`flex flex-col gap-2 border-t px-6 py-4 sm:flex-row ${isDark ? 'border-white/10 bg-white/[0.02]' : 'border-ink/10 bg-ink/[0.02]'}`}
              >
                <button
                  type="button"
                  onClick={rejectAll}
                  className={`flex-1 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                    isDark
                      ? 'border-white/10 bg-white/[0.06] text-white/70 hover:bg-white/10 hover:text-white'
                      : 'border-ink/10 bg-ink/[0.04] text-ink/60 hover:bg-ink/10 hover:text-ink'
                  }`}
                >
                  {t("Recusar tudo")}
                </button>
                <button
                  type="button"
                  onClick={() => saveCustom(draft)}
                  className={`flex-1 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                    isDark
                      ? 'border-white/10 bg-white text-black hover:bg-white/90'
                      : 'border-ink/10 bg-ink text-white hover:bg-ink/90'
                  }`}
                >
                  {t("Salvar escolhas")}
                </button>
                <MetallicButton
                  type="button"
                  onClick={acceptAll}
                  className="min-h-11 flex-1 px-4 py-2.5 text-xs"
                >
                  {t("Aceitar tudo")}
                </MetallicButton>
              </div>

              <div className={`border-t px-6 py-3 ${isDark ? 'border-white/10' : 'border-ink/10'}`}>
                <p
                  className={`flex items-center justify-center gap-2 text-center font-mono text-[10px] uppercase tracking-[0.16em] ${isDark ? 'text-white/30' : 'text-ink/35'}`}
                >
                  <ShieldCheck size={12} strokeWidth={2} aria-hidden="true" />
                  {t("LGPD · sem rastreio antes do aceite")}
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </CookieConsentContext.Provider>
  );
}

export default CookieConsentProvider;
