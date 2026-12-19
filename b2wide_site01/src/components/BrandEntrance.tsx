'use client';

import { motionMedia } from '@/lib/motion-policy';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LOGO_B2_PATH, LOGO_VIEWBOX, LOGO_WIDE_PATH } from '@/lib/brand-logo-paths';
import { useScrollContext } from './SmoothScrollProvider';
import styles from './BrandEntrance.module.css';
import { BrandSymbol } from './BrandSymbol';
import { useLocale } from '@/lib/locale';
import { recordMotion } from '@/lib/motion-diagnostics';

interface BrandEntranceProps {
  onComplete: (entered: boolean) => void;
  nonce?: string;
}

/** The shine is clipped to the letters themselves; a data URI needs no request. */
const logoMask = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${LOGO_VIEWBOX}'><path d='${LOGO_B2_PATH}${LOGO_WIDE_PATH}'/></svg>`)}")`;

/** Server-rendered cover prevents the hero flashing before the opening fade. */
export const INTRO_SEEN_KEY = 'b2wide-intro-seen';
// Runs before the cover paints so a returning visitor never sees it flash.
const introSeenBootstrap = `try{if(sessionStorage.getItem('${INTRO_SEEN_KEY}'))document.documentElement.dataset.introSeen='1'}catch(e){}`;

export default function BrandEntrance({ onComplete, nonce }: BrandEntranceProps) {
  const { t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const exitRef = useRef<(() => void) | null>(null);
  const completeRef = useRef<(() => void) | null>(null);
  const [phase, setPhase] = useState<'pending' | 'entering' | 'leaving'>('pending');
  const { lenis } = useScrollContext();
  const lenisRef = useRef(lenis);
  useEffect(() => { lenisRef.current = lenis; }, [lenis]);
  const releasedRef = useRef(false);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    // The intro plays once per browser session; the footer can replay it. When the
    // scripts arrive after the CSS cover already expired, the visitor is reading
    // the page: never put the cover back over it.
    if (motionMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.introSeen
      || getComputedStyle(dialog).visibility === 'hidden') {
      dialog.dataset.dismissed = 'true';
      dialog.close();
      onComplete(true);
      return;
    }
    let disposed = false;
    let completed = false;
    let leaving = false;
    let started = false;
    let frame = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const computed = getComputedStyle(dialog);
    // The CSS compiler may normalize milliseconds to seconds. Preserve the unit.
    const durationInMs = (property: string, fallback: number) => {
      const value = computed.getPropertyValue(property).trim();
      const amount = parseFloat(value);
      if (!Number.isFinite(amount) || amount <= 0) return fallback;
      return value.endsWith('ms') ? amount : value.endsWith('s') ? amount * 1000 : fallback;
    };
    const duration = durationInMs('--entry-duration', 2600);
    const exitDuration = durationInMs('--exit-duration', 900);
    // The CSS timeline starts at first paint, before hydration: time already
    // played there counts, so a slow phone never waits for the intro twice.
    const played = Number(dialog.getAnimations()[0]?.currentTime ?? 0);
    const openedAt = performance.now() - Math.min(played, duration);
    const htmlOverflow = document.documentElement.style.overflow;
    const bodyOverflow = document.body.style.overflow;
    const notify = () => document.dispatchEvent(new Event('b2wide-entry-change'));
    const later = (callback: () => void, ms: number) => {
      const timer = setTimeout(() => { timers.delete(timer); callback(); }, ms);
      timers.add(timer);
      return timer;
    };
    const complete = () => {
      if (disposed || completed) return;
      completed = true;
      try { sessionStorage.setItem(INTRO_SEEN_KEY, '1'); } catch { /* private mode */ }
      recordMotion('presentation', 'completed');
      dialog.close();
      notify();
      onComplete(true);
    };
    let released = false;
    const releaseScroll = () => {
      if (released) return;
      released = true;
      releasedRef.current = true;
      document.documentElement.style.overflow = htmlOverflow;
      document.body.style.overflow = bodyOverflow;
      lenisRef.current?.start();
    };
    const beginExit = () => {
      if (disposed || completed || leaving) return;
      leaving = true;
      recordMotion('presentation', 'leaving');
      // Hand the page back as the fade starts: a modal dialog makes the document
      // inert, so reopen it non-modally and release the scroll lock right away.
      if (dialog.open) { dialog.close(); dialog.show(); }
      releaseScroll();
      later(complete, exitDuration + 500);
      // Give the hero two paints to settle before the opaque cover starts fading.
      warm();
      reveal();
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          if (disposed) return;
          setPhase('leaving');
          later(complete, exitDuration);
        });
      });
    };
    let entryTimer: ReturnType<typeof setTimeout> | undefined;
    let warmTimer: ReturnType<typeof setTimeout> | undefined;
    let revealTimer: ReturnType<typeof setTimeout> | undefined;
    // Mounts the real hero (WebGL shaders, entrance choreography) while the cover is
    // still opaque, so the fade that follows only has to dissolve.
    const reveal = () => {
      if (disposed || dialog.dataset.revealing) return;
      dialog.dataset.revealing = 'true';
      notify();
    };
    const warm = () => {
      if (disposed || dialog.dataset.warm) return;
      dialog.dataset.warm = 'true';
      notify();
    };
    const scheduleEnd = () => {
      if (entryTimer) { clearTimeout(entryTimer); timers.delete(entryTimer); }
      if (warmTimer) { clearTimeout(warmTimer); timers.delete(warmTimer); }
      if (revealTimer) { clearTimeout(revealTimer); timers.delete(revealTimer); }
      const now = performance.now();
      // Leave the hero a moment to settle even when hydration arrived very late.
      const deadline = Math.max(openedAt + duration, now + 900);
      entryTimer = later(beginExit, deadline - now);
      // The intro animates only opacity and transform (off the main thread), so the
      // page does its heavy setup behind the opaque cover: scroll scenes first, then
      // the hero well before the fade, leaving the fade nothing to compete with.
      warmTimer = later(warm, 120);
      revealTimer = later(reveal, Math.max(120, deadline - now - 1700));
    };
    const start = () => {
      if (disposed || completed || leaving || started) return;
      started = true;
      setPhase('entering');
      recordMotion('presentation', 'entering', `effectiveMotion=full; durationMs=${duration}`);
      scheduleEnd();
    };

    exitRef.current = beginExit;
    completeRef.current = complete;
    dialog.close();
    dialog.showModal();
    recordMotion('presentation', 'open');
    dialog.focus({ preventScroll: true });
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    window.scrollTo({ top: 0, behavior: 'instant' });
    notify();

    // Never wait for fonts or a shader before showing movement.
    start();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      exitRef.current = null;
      completeRef.current = null;
      dialog.close();
      releaseScroll();
      notify();
    };
  }, [onComplete]);

  useEffect(() => {
    if (!lenis || releasedRef.current) return;
    lenis.stop();
    lenis.scrollTo(0, { immediate: true, force: true });
    return () => { lenis.start(); };
  }, [lenis]);

  return <>
    <script nonce={nonce} dangerouslySetInnerHTML={{ __html: introSeenBootstrap }} />
    <noscript><style>{'[data-presentation] { display: none !important; }'}</style></noscript>
    <dialog
      ref={dialogRef}
      open
      tabIndex={-1}
      data-presentation
      suppressHydrationWarning
      data-phase={phase}
      data-lenis-prevent
       aria-label={t('Apresentação B2WIDE')}
      className={styles.dialog}
      onCancel={event => { event.preventDefault(); exitRef.current?.(); }}
      onClick={() => exitRef.current?.()}
      onTransitionEnd={event => {
        if (phase === 'leaving' && event.target === event.currentTarget && event.propertyName === 'opacity') completeRef.current?.();
      }}
    >
      <div className={styles.stage}>
        <div role="img" aria-label="B2WIDE" className={styles.brandRow}>
        <BrandSymbol className={styles.symbol} />
        <div className={styles.lockup}>
          <svg className={styles.logo} viewBox={LOGO_VIEWBOX} aria-hidden="true"><path d={`${LOGO_B2_PATH}${LOGO_WIDE_PATH}`} /></svg>
          <span className={styles.shine} style={{ maskImage: logoMask, WebkitMaskImage: logoMask }} aria-hidden="true"><i /></span>
        </div>
        </div>
      </div>
      <button type="button" className={styles.skip} onClick={event => { event.stopPropagation(); exitRef.current?.(); }}>{t('Pular introdução')}</button>
    </dialog>
  </>;
}
