'use client';


import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject, Fragment } from 'react';
import { usePresentationGate } from '@/lib/use-presentation-active';
import { motionError, recordMotion } from '@/lib/motion-diagnostics';
import { useScrollContext } from '../SmoothScrollProvider';
import styles from './glass-cards.module.css';
import { createStableViewport } from '@/lib/scroll-profile';
import { usePrefersReducedMotion } from '@/lib/use-prefers-reduced-motion';
import { SPRING_SNAPPY, springProgress } from '@/lib/spring';
import { createCardStory } from '../sections/ecosystem-card-motion';

export interface GlassCardData {
  id: string;
  title: string;
  description: string;
  color: string;
  ink?: string;
  accent?: string;
  badge?: string;
  children?: ReactNode;
}

/** Adapted from the supplied stacking-glass example; owns only this scene's GSAP context. */
export function StackedCards({ items, stageRef }: { items: GlassCardData[]; stageRef: RefObject<HTMLDivElement | null> }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const presenting = usePresentationGate();
  const reduced = usePrefersReducedMotion();
  const { lenis } = useScrollContext();
  // Read at focus time: Lenis arriving after load must not rebuild the whole pinned stack.
  const lenisRef = useRef(lenis);
  useEffect(() => { lenisRef.current = lenis; }, [lenis]);
  const contentKey = items.map(item => `${item.id}:${item.title}:${item.description}`).join('|');
  useEffect(() => {
    const stage = stageRef.current;
    const viewport = viewportRef.current;
    if (!stage || !viewport || presenting || reduced) return;
    let disposed = false;
    let revert = () => {};
    void Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (disposed) return;
      gsap.registerPlugin(ScrollTrigger);
      const media = gsap.matchMedia();
      revert = () => media.revert();
      media.add('(min-width: 0px)', () => {
        const cards = [...viewport.querySelectorAll<HTMLElement>('[data-glass-card]')];
        if (!cards.length) return;
        stage.dataset.scrollCards = 'true';
        viewport.dataset.stacked = 'true';
        const viewportSize = createStableViewport();
        const clearance = () => Math.min(110, Math.max(80, Math.round(viewportSize().height * .25)));
        const peek = () => Math.min(6, viewport.clientHeight * .02);
        const fit = () => {
          const headingHeight = viewport.getBoundingClientRect().top - stage.getBoundingClientRect().top;
          const height = Math.max(140, Math.floor(viewportSize().height - clearance() - headingHeight - 24));
          stage.style.setProperty('--chapter-height', `${height}px`);
          stage.style.setProperty('--stack-offset', `${Math.min(6, height * .02) * (cards.length - 1)}px`);
        };
        fit();
        cards.forEach((card, index) => gsap.set(card, { y: index ? viewport.clientHeight + 24 : 0, scale: 1, transformOrigin: 'center top' }));
        let active = -1;
        const activationTimes = [0];
        const arrivals = [0];
        const timeline = gsap.timeline({
          scrollTrigger: {
            id: 'ecosystem-cards', trigger: stage, pin: stage,
            // Async effects and breakpoint changes can create upstream pins later.
            refreshPriority: 1,
            start: () => `top ${clearance()}px`,
            end: () => `+=${Math.round(Math.max((viewportSize().height - clearance()) * 1.2, viewport.clientHeight * Math.max(1, cards.length - 1) * .55))}`,
            scrub: .65, invalidateOnRefresh: true, anticipatePin: 1, onRefreshInit: fit,
            onRefresh(trigger) {
              stage.dataset.stackStart = String(trigger.start);
              stage.dataset.stackEnd = String(trigger.end);
            },
          },
          onUpdate() {
            let next = 0;
            activationTimes.forEach((time, index) => { if (this.time() >= time) next = index; });
            if (next === active) return;
            active = next;
            cards.forEach((card, index) => { card.dataset.active = String(index === active); });
          },
        });
        timeline.addLabel('card-0', 0).to({}, { duration: 1.5 });
        for (let index = 1; index < cards.length; index++) {
          const start = 1.5 + (index - 1) * 1.9;
          arrivals.push(start + .45);
          activationTimes.push(start + .55);
          timeline.fromTo(cards[index], { y: () => viewport.clientHeight + 24 }, { y: () => index * peek(), duration: .8, ease: 'none', immediateRender: false }, start);
          cards.slice(0, index).forEach((card, older) => timeline.fromTo(card,
            { scale: Math.max(.78, 1 - (index - older - 1) * .04) },
            { scale: Math.max(.78, 1 - (index - older) * .04), duration: .8, ease: 'none', immediateRender: false }, start));
          timeline.addLabel(`card-${index}`, start + 1.75);
        }
        // The first card builds itself while the section scrolls into view, so it
        // never arrives empty at the pin; the others build as they arrive.
        gsap.timeline({ scrollTrigger: { id: 'ecosystem-first-card', trigger: stage, start: 'top 85%', end: () => `top ${clearance()}px`, scrub: .6, invalidateOnRefresh: true } })
          .add(createCardStory(gsap, cards[0], cards[0].dataset.solution!));
        cards.slice(1).forEach((card, index) => {
          timeline.add(createCardStory(gsap, card, card.dataset.solution!), arrivals[index + 1]);
        });
        timeline.to({}, { duration: .25 });
        timeline.addLabel('card-0', 1.35);
        cards.forEach((card, index) => { card.dataset.stackProgress = String(timeline.labels[`card-${index}`] / timeline.duration()); });
        cards[0].dataset.active = 'true';
        // Drag horizontally through the same timeline as native vertical scroll.
        const trigger = timeline.scrollTrigger!;
        const stops = cards.map(card => Number(card.dataset.stackProgress));
        const spring = { ...SPRING_SNAPPY, zeta: .76 };
        // `axis` stays undecided until the gesture clearly moves; vertical gestures are
        // released to native scroll so the drag can never fight (or trap) the page.
        let drag: { id: number; x: number; y: number; axis?: 'x' | 'y'; start: number; index: number; width: number } | undefined;
        let frame = 0;
        const cancel = () => {
          cancelAnimationFrame(frame);
          drag = undefined;
        };
        const seek = (progress: number) => {
          const target = trigger.start + (trigger.end - trigger.start) * progress;
          if (lenisRef.current) lenisRef.current.scrollTo(target, { immediate: true });
          else window.scrollTo({ top: target, behavior: 'instant' });
          trigger.getTween()?.progress(1);
          timeline.progress(progress);
        };
        const down = (event: PointerEvent) => {
          if (!event.isPrimary || event.button || (event.target as Element).closest('button,a,input')) return;
          cancel();
          drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: timeline.progress(), index: Math.max(0, active), width: viewport.clientWidth };
        };
        const move = (event: PointerEvent) => {
          if (drag?.id !== event.pointerId) return;
          const dx = drag.x - event.clientX;
          if (!drag.axis) {
            const dy = drag.y - event.clientY;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
            drag.axis = Math.abs(dx) > Math.abs(dy) * 1.4 ? 'x' : 'y';
            if (drag.axis === 'y') { drag = undefined; return; }
            viewport.setPointerCapture(event.pointerId);
          }
          const next = stops[Math.max(0, Math.min(stops.length - 1, drag.index + Math.sign(dx)))];
          const fraction = Math.min(1, Math.abs(dx) / (drag.width * .55));
          seek(drag.start + (next - drag.start) * fraction);
        };
        const release = (event: PointerEvent) => {
          if (drag?.id !== event.pointerId) return;
          const dx = drag.x - event.clientX;
          const { index, axis } = drag;
          cancel();
          if (axis !== 'x') return;
          const from = timeline.progress();
          const step = Math.abs(dx) > 32 ? Math.sign(dx) : 0;
          const to = stops[Math.max(0, Math.min(stops.length - 1, index + step))];
          const start = performance.now();
          const settle = (now: number) => {
            const elapsed = now - start;
            if (elapsed >= spring.duration) return seek(to);
            seek(Math.max(0, Math.min(1, from + (to - from) * springProgress(spring, elapsed / 1000))));
            frame = requestAnimationFrame(settle);
          };
          frame = requestAnimationFrame(settle);
        };
        const controller = new AbortController();
        const options = { signal: controller.signal };
        viewport.addEventListener('pointerdown', down, options);
        viewport.addEventListener('pointermove', move, options);
        viewport.addEventListener('pointerup', release, options);
        viewport.addEventListener('pointercancel', cancel, options);
        viewport.addEventListener('lostpointercapture', () => { drag = undefined; }, options);
        window.addEventListener('wheel', cancel, { ...options, passive: true });
        window.addEventListener('keydown', cancel, options);
        const revealFocus = (event: FocusEvent) => {
          const card = (event.target as HTMLElement).closest<HTMLElement>('[data-glass-card]');
          const index = card ? cards.indexOf(card) : -1;
          if (index < 0) return;
          viewport.scrollTop = 0;
          if (card!.dataset.active === 'true') return;
          const progress = timeline.labels[`card-${index}`] / timeline.duration();
          cancel();
          seek(progress);
        };
        stage.addEventListener('focusin', revealFocus);
        const near = new IntersectionObserver(([entry]) => { viewport.dataset.stackNear = String(entry.isIntersecting); }, { rootMargin: '50% 0px' });
        near.observe(stage);
        return () => {
          controller.abort();
          cancel();
          near.disconnect();
          delete viewport.dataset.stackNear;
          stage.removeEventListener('focusin', revealFocus);
          viewport.scrollTop = 0;
          cards.forEach(card => { card.style.removeProperty('transform'); delete card.dataset.active; delete card.dataset.stackProgress; });
          stage.style.removeProperty('--chapter-height');
          stage.style.removeProperty('--stack-offset');
          delete stage.dataset.scrollCards;
          delete stage.dataset.stackStart; delete stage.dataset.stackEnd;
          delete viewport.dataset.stacked;
        };
      }, stage);
      // No explicit refresh: the pin already queues a full ScrollTrigger refresh.
    }).catch(error => { revert(); recordMotion('glassCards', 'initialization-error', motionError(error)); });
    return () => { disposed = true; revert(); };
  }, [items.length, contentKey, presenting, reduced, stageRef]);

  return <div ref={viewportRef} className={styles.viewport} data-ecosystem-viewport data-stack-reduced={reduced}>
    <div className={styles.stack} data-ecosystem-track>
      {items.map((item, index) => <article tabIndex={0} aria-label={item.title} key={item.id} data-glass-card data-glass-dark={Boolean(item.ink) || undefined} data-solution={item.id} className={styles.card} style={{ '--glass-color': item.color, '--glass-ink': item.ink ?? '#19171c', '--glass-accent': item.accent ?? 'currentColor', '--glass-order': index } as CSSProperties}>
        <div className={styles.surface}>
          <div className={styles.content} data-glass-copy>
            <div className={styles.intro} data-card-intro>
              {item.badge && <span className={styles.badge} data-card-reveal>{item.badge}</span>}
              <h3 data-heading-static aria-label={item.title}>{item.title.split(' ').map((word, wordIndex) => <Fragment key={wordIndex}>{wordIndex > 0 && ' '}<span className={styles.titleWord} aria-hidden="true"><span data-card-reveal>{word}</span></span></Fragment>)}</h3>
              <p data-card-reveal>{item.description}</p>
            </div>
            {item.children && <div className={styles.details} data-card-visual>{item.children}</div>}
          </div>
        </div>
      </article>)}
    </div>
  </div>;
}
