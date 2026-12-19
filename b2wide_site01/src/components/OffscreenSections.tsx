'use client';

import { useLayoutEffect } from 'react';

/** Sections after the pinned ecosystem stack: they hold no pin, so containment is safe. */
const TARGETS = '#main-content > :nth-child(n+5), [data-edge-stage] > .footer-transition';

/**
 * Lets the browser skip style, layout and paint for sections far from the screen.
 * Each section reserves its exact measured height, so the page height, the scroll
 * scenes and the section links stay exactly where they were.
 */
export function OffscreenSections() {
  useLayoutEffect(() => {
    let width = -1;
    let disposed = false;
    const apply = (force = false) => {
      if (disposed || (!force && innerWidth === width)) return;
      width = innerWidth;
      const sections = [...document.querySelectorAll<HTMLElement>(TARGETS)];
      // Measure every section fully rendered, then reserve that height.
      sections.forEach(section => delete section.dataset.offscreen);
      // The reserved size is the content box: padding and borders are added to it.
      const heights = sections.map(section => {
        const style = getComputedStyle(section);
        const box = ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth'] as const;
        return section.getBoundingClientRect().height - box.reduce((sum, key) => sum + parseFloat(style[key]), 0);
      });
      sections.forEach((section, index) => {
        section.style.setProperty('contain-intrinsic-size', `auto ${heights[index].toFixed(2)}px`);
        section.dataset.offscreen = '';
      });
    };
    const onResize = () => apply();
    apply();
    // Fonts and late stylesheets can still change heights: measure once more when
    // everything has arrived, so no section keeps a stale reservation.
    const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
    void Promise.all([loaded, document.fonts.ready]).then(() => requestAnimationFrame(() => apply(true)));
    window.addEventListener('resize', onResize);
    return () => {
      disposed = true;
      window.removeEventListener('resize', onResize);
      document.querySelectorAll<HTMLElement>(TARGETS).forEach(section => {
        delete section.dataset.offscreen;
        section.style.removeProperty('contain-intrinsic-size');
      });
    };
  }, []);
  return null;
}
