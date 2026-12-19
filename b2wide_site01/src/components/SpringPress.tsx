'use client';

import { useEffect } from 'react';
import { SPRING_SNAPPY, springValues } from '@/lib/spring';
import { motionMedia } from '@/lib/motion-policy';

/**
 * One physical feel for everything clickable: press sinks fast, release springs
 * back past rest and settles, mouse hover lifts on the same spring.
 *
 * Runs on the individual `scale` property through the Web Animations API, so it
 * composes with each component's own `transform` (GSAP, hovers, menus) and does
 * not depend on, or override, any component's `transition` list.
 * Opt out with data-no-spring on the element or an ancestor.
 */
const CLICKABLE = [
  'button',
  '[role="button"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="menuitemradio"]',
  '[role="option"]',
  '[role="switch"]',
  'summary',
  'a[href]',
  'label[for]',
].join(',');

const PRESS_MS = 110;
const running = new WeakMap<HTMLElement, Animation>();
const hovered = new WeakSet<HTMLElement>();

function target(node: EventTarget | null): HTMLElement | null {
  if (!(node instanceof Element)) return null;
  const el = node.closest<HTMLElement>(CLICKABLE);
  if (!el || el.closest('[data-no-spring]')) return null;
  if (el.matches(':disabled, [aria-disabled="true"]')) return null;
  // Transforms do not apply to inline boxes: plain text links keep their underline cue.
  if (getComputedStyle(el).display === 'inline') return null;
  return el;
}

/** Amplitude in pixels, not percent: a big card moves as much as a small pill. */
function amplitude(el: HTMLElement) {
  const { width, height } = el.getBoundingClientRect();
  const size = Math.max(width, height, 1);
  return {
    press: Math.max(0.9, Math.min(0.985, 1 - 7 / size)),
    hover: Math.min(1.06, Math.max(1.008, 1 + 4 / size)),
  };
}

function currentScale(el: HTMLElement) {
  const value = getComputedStyle(el).scale;
  if (!value || value === 'none') return 1;
  return Number.parseFloat(value) || 1;
}

function animate(el: HTMLElement, to: number, press = false) {
  const from = currentScale(el);
  running.get(el)?.cancel();
  if (Math.abs(from - to) < 0.0005 && to === 1) { running.delete(el); return; }
  const animation = press
    ? el.animate([{ scale: String(from) }, { scale: String(to) }], { duration: PRESS_MS, easing: 'cubic-bezier(.3, 0, .5, 1)', fill: 'forwards' })
    : el.animate(springValues(SPRING_SNAPPY, from, to).map(v => ({ scale: String(v) })), { duration: SPRING_SNAPPY.duration, easing: 'linear', fill: 'forwards' });
  running.set(el, animation);
  // Back at rest: drop the animation so the element's own CSS owns `scale` again.
  if (to === 1) animation.finished.then(() => { if (running.get(el) === animation) { animation.cancel(); running.delete(el); } }, () => {});
}

const rest = (el: HTMLElement) => (hovered.has(el) ? amplitude(el).hover : 1);

export function SpringPress() {
  useEffect(() => {
    // Interaction feedback honours the visitor's real OS setting (see postcss-full-motion.cjs).
    const reduced = motionMedia('(prefers-reduced-motion: reduce)');
    const hover = window.matchMedia('(hover: hover) and (pointer: fine)');
    let pressed: HTMLElement | null = null;

    const release = () => {
      if (!pressed) return;
      const el = pressed;
      pressed = null;
      animate(el, rest(el));
    };
    const onDown = (event: PointerEvent) => {
      if (reduced.matches || event.button !== 0) return;
      const el = target(event.target);
      if (!el) return;
      pressed = el;
      animate(el, amplitude(el).press, true);
    };
    const onOver = (event: PointerEvent) => {
      if (reduced.matches || event.pointerType !== 'mouse' || !hover.matches) return;
      const el = target(event.target);
      if (!el || hovered.has(el)) return;
      hovered.add(el);
      if (pressed !== el) animate(el, amplitude(el).hover);
    };
    const onOut = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const el = target(event.target);
      if (!el || !hovered.has(el)) return;
      // Moving between children of the same control is not leaving it.
      if (event.relatedTarget instanceof Node && el.contains(event.relatedTarget)) return;
      hovered.delete(el);
      if (pressed === el) release();
      else animate(el, 1);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (reduced.matches || event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return;
      const el = target(document.activeElement);
      if (!el) return;
      pressed = el;
      animate(el, amplitude(el).press, true);
    };

    const options = { passive: true, capture: true } as const;
    document.addEventListener('pointerdown', onDown, options);
    document.addEventListener('pointerup', release, options);
    document.addEventListener('pointercancel', release, options);
    document.addEventListener('pointerover', onOver, options);
    document.addEventListener('pointerout', onOut, options);
    document.addEventListener('keydown', onKeyDown, options);
    document.addEventListener('keyup', release, options);
    window.addEventListener('blur', release);
    return () => {
      document.removeEventListener('pointerdown', onDown, options);
      document.removeEventListener('pointerup', release, options);
      document.removeEventListener('pointercancel', release, options);
      document.removeEventListener('pointerover', onOver, options);
      document.removeEventListener('pointerout', onOut, options);
      document.removeEventListener('keydown', onKeyDown, options);
      document.removeEventListener('keyup', release, options);
      window.removeEventListener('blur', release);
    };
  }, []);
  return null;
}
