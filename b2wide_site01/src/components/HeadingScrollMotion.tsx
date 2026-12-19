'use client';

import { scheduleScrollRefresh } from '@/lib/schedule-scroll-refresh';

import { usePrefersReducedMotion } from '@/lib/use-prefers-reduced-motion';
import { useEffect } from 'react';
import { useLocale } from '@/lib/locale';
import { usePresentationGate } from '@/lib/use-presentation-active';
import { motionError, recordMotion } from '@/lib/motion-diagnostics';

const HEADINGS = 'h1, h2, h3, h4, h5, h6';
const hasOwnMotion = (heading: Element) => heading.hasAttribute('data-heading-static') || heading.hasAttribute('data-scroll-fill-heading') || Boolean(heading.closest('dialog, [aria-hidden="true"], .sr-only'));

/** A view() timeline follows the nearest scroll box, so it only matches the page
 *  when no ancestor between the heading and the root creates one. */
const followsPage = (heading: Element, root: Element) => {
  for (let node = heading.parentElement; node && node !== root; node = node.parentElement) {
    if (/(hidden|auto|scroll)/.test(getComputedStyle(node).overflow)) return false;
  }
  return true;
};
/** Layout position, ignoring the transforms the animations themselves apply. */
const layoutTop = (element: HTMLElement) => {
  let top = 0;
  for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
  return top;
};

/** One scroll animation per heading, including headings mounted by lazy sections. */
export function HeadingScrollMotion() {
  const reduce = usePrefersReducedMotion();
  const presenting = usePresentationGate();
  const { locale } = useLocale();

  useEffect(() => {
    if (presenting || reduce) return;
    let disposed = false;
    let cleanup = () => {};
    void Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
      const root = document.querySelector<HTMLElement>('.landing-page');
      if (disposed || !root) return;
      gsap.registerPlugin(ScrollTrigger);
      const headings = new Map<HTMLElement, () => void>();
      let frame = 0;
      let lastWidth = -1;
      let lastHeight = -1;
      let settle: ReturnType<typeof setTimeout> | undefined;
      let positions = '';
      const native = CSS.supports('animation-timeline: view()');
      const measure = () => ScrollTrigger.getAll().map(item => {
        const element = (item.pin?.parentElement ?? item.trigger) as HTMLElement | undefined;
        return element ? layoutTop(element) : 0;
      }).join(',');
      const remember = () => { positions = measure(); };
      ScrollTrigger.addEventListener('refresh', remember);

      const sync = () => {
        frame = 0;
        if (disposed) return;
        let changed = false;
        headings.forEach((revert, heading) => {
          if (!root.contains(heading) || hasOwnMotion(heading)) {
            // Only GSAP headings leave a ScrollTrigger behind to recompute.
            if (heading.dataset.headingNative === undefined) changed = true;
            revert(); headings.delete(heading);
          }
        });
        root.querySelectorAll<HTMLElement>(HEADINGS).forEach(heading => {
          if (headings.has(heading) || hasOwnMotion(heading)) return;
          // Native scroll-driven motion needs no ScrollTrigger and never refreshes.
          if (native && followsPage(heading, root)) {
            heading.dataset.headingScroll = 'ready';
            heading.dataset.headingNative = '';
            headings.set(heading, () => { delete heading.dataset.headingScroll; delete heading.dataset.headingNative; });
            return;
          }
          const context = gsap.context(() => {
            gsap.fromTo(heading, { autoAlpha: .65, y: 24 }, {
              autoAlpha: 1, y: 0, ease: 'none',
              scrollTrigger: {
                id: `heading-${heading.id || headings.size}`,
                trigger: heading, start: 'clamp(top 92%)', end: 'clamp(top 62%)',
                scrub: .4, invalidateOnRefresh: true,
              },
            });
          }, root);
          heading.dataset.headingScroll = 'ready';
          headings.set(heading, () => { context.revert(); delete heading.dataset.headingScroll; });
          changed = true;
        });
        const width = root.offsetWidth;
        const height = root.offsetHeight;
        // The initial ResizeObserver delivery and fonts.ready often describe
        // the same layout. Avoid refreshing every trigger repeatedly at startup.
        clearTimeout(settle);
        // A trigger measures itself when created, so only the first pass and a width
        // change need everything recomputed.
        // The first pass only needs it when it created GSAP headings.
        if (width !== lastWidth && (lastWidth !== -1 || changed)) scheduleScrollRefresh(ScrollTrigger);
        else if (height !== lastHeight) {
          // Drawers and tabs resize the page on every frame: wait until they settle,
          // then recompute only if something animated actually moved.
          settle = setTimeout(() => { if (!disposed && measure() !== positions) scheduleScrollRefresh(ScrollTrigger); }, 220);
        }
        else if (changed) remember();
        lastWidth = width;
        lastHeight = height;
        recordMotion('headingGsap', 'initialized', `${headings.size} headings`);
      };
      const schedule = () => { if (!disposed && !frame) frame = requestAnimationFrame(sync); };
      const containsHeading = (node: Node) => node instanceof Element && (node.matches(HEADINGS) || !!node.querySelector(HEADINGS));
      const observer = new MutationObserver(records => {
        // Ignore character-by-character typing and other unrelated DOM updates.
        if (records.some(record => record.type === 'attributes' || [...record.addedNodes, ...record.removedNodes].some(containsHeading))) schedule();
      });
      observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-heading-static', 'data-scroll-fill-heading'] });
      const resize = new ResizeObserver(schedule);
      resize.observe(root);
      cleanup = () => {
        cancelAnimationFrame(frame);
        clearTimeout(settle);
        ScrollTrigger.removeEventListener('refresh', remember);
        observer.disconnect(); resize.disconnect();
        headings.forEach(revert => revert()); headings.clear();
      };
      sync();
      void document.fonts.ready.then(schedule);
    }).catch(error => {
      cleanup();
      if (!disposed) recordMotion('headingGsap', 'initialization-error', motionError(error));
    });
    return () => { disposed = true; cleanup(); };
  }, [presenting, locale, reduce]);

  return null;
}
