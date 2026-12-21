'use client';

import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { useLocale } from '@/lib/locale';
import { commercialHref } from '@/lib/commercial';
import { diagnosticMessage } from '@/config/solutions';

type Quiz = ComponentType<{ open: boolean; onClose: () => void }>;

/** Only the main CTAs (header, hero, final CTA) open the quiz; other WhatsApp links go straight to WhatsApp. */
const SELECTOR = 'a[data-quiz]';

let pending: Promise<Quiz> | null = null;
/** One shared download; a failed one is forgotten so the next click retries. */
function loadQuiz(): Promise<Quiz> {
  pending ??= import('./DiagnosticQuiz').then(module => module.default).catch(error => { pending = null; throw error; });
  return pending;
}

/** The hash also opens the quiz when a contact link is opened in another tab. */
export function DiagnosticQuizLauncher() {
  const { t } = useLocale();
  const [Quiz, setQuiz] = useState<Quiz | null>(null);
  const [open, setOpen] = useState(false);
  // A new session per opening: no half-answered quiz survives a reopen.
  const [session, setSession] = useState(0);
  const fallback = useRef(commercialHref(t(diagnosticMessage)));
  useEffect(() => { fallback.current = commercialHref(t(diagnosticMessage)); }, [t]);

  const show = useCallback((href?: string) => {
    loadQuiz().then(component => {
      setQuiz(() => component);
      setSession(current => current + 1);
      setOpen(true);
    }).catch(() => {
      // Never strand the visitor: without the quiz, the link still talks to the team.
      window.open(href && href.startsWith('http') ? href : fallback.current, '_blank', 'noopener');
    });
  }, []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>(SELECTOR) : null;
      if (!link || link.closest('#diagnostic-quiz')) return;
      event.preventDefault();
      link.focus({ preventScroll: true });
      const menu = link.closest('dialog[open]');
      const launch = () => show(link.dataset.whatsapp);
      if (menu) menu.addEventListener('close', launch, { once: true });
      else launch();
    };
    const warm = (event: Event) => {
      if (event.target instanceof Element && event.target.closest(SELECTOR)) loadQuiz().catch(() => {});
    };
    const fromHash = () => { if (location.hash === '#contact') show(); };
    document.addEventListener('click', onClick, true);
    document.addEventListener('pointerover', warm, { passive: true });
    document.addEventListener('focusin', warm);
    window.addEventListener('hashchange', fromHash);
    fromHash();
    return () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('pointerover', warm);
      document.removeEventListener('focusin', warm);
      window.removeEventListener('hashchange', fromHash);
    };
  }, [show]);

  return Quiz ? <Quiz key={session} open={open} onClose={() => setOpen(false)} /> : null;
}
