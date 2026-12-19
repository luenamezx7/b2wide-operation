'use client';

import { useEffect } from 'react';
import { createEdgeSpring } from '@/lib/edge-spring';
import { useScrollContext } from './SmoothScrollProvider';

/** Furthest stretch in px (approached asymptotically) and how readily the page
 *  gives (rubber-band coefficient). */
const LIMIT = 150;
const GIVE = .55;

/**
 * Rubber-band at the top of the page, drawn as a transform on the content stage.
 *
 * The real scroll position never changes, so nothing scroll-linked reacts to a
 * pull: the header keeps its state, hero choreography and progress stay put,
 * and there is no layout or Lenis resize per gesture. Fixed UI (header, edge
 * blur) lives outside the stage and stays still.
 *
 * The bottom edge has no spring: the page simply ends on the brand closing.
 * Only trackpad and touch gestures stretch the page; a stepped mouse wheel
 * pressing against the top does nothing, as on a native page.
 */
export function EdgeSpring() {
  const { lenis } = useScrollContext();

  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.landing-page');
    const stage = root?.querySelector<HTMLElement>('[data-edge-stage]');
    if (!root || !stage) return;
    const html = document.documentElement;
    const previousOverscroll = html.style.overscrollBehaviorY;
    html.style.overscrollBehaviorY = 'none';
    root.dataset.edgeSpring = 'ready';
    const state = { position: 0, velocity: 0, time: 0 };
    let active = false;
    let raf = 0;
    let inputFrame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let touch: { x: number; y: number } | null = null;

    const paint = (position: number) => {
      const value = Math.max(0, Math.min(LIMIT, position));
      state.position = value;
      const offset = Math.round(value * 10) / 10;
      root.style.setProperty('--edge-top', `${Math.round(offset)}px`);
      stage.style.transform = `translate3d(0, ${offset}px, 0)`;
    };
    const finish = () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(inputFrame);
      inputFrame = 0;
      if (!active) return;
      active = false;
      state.position = state.velocity = 0;
      root.style.setProperty('--edge-top', '0px');
      stage.style.transform = '';
      stage.style.willChange = '';
      stage.style.pointerEvents = '';
      root.dataset.edgeSpring = 'ready';
    };
    const blocked = () => document.hidden || lenis?.isStopped || Boolean(document.querySelector('dialog[open]')) || document.body.style.overflow === 'hidden';
    const begin = () => {
      active = true;
      root.dataset.edgeSpring = 'top';
      stage.style.willChange = 'transform';
      // Content sliding under a still cursor would re-run hover every frame;
      // the stage ignores the pointer until it settles.
      stage.style.pointerEvents = 'none';
    };
    const release = () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      if (!active) return;
      if (!state.position || blocked()) { finish(); return; }
      const velocity = performance.now() - state.time < 100 ? state.velocity : 0;
      const solver = createEdgeSpring(state.position, 0, velocity);
      const start = performance.now();
      const frame = (now: number) => {
        if (blocked()) { finish(); return; }
        const sample = solver.next(now - start);
        if (sample.done || sample.value < .5) { finish(); return; }
        paint(sample.value);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };
    const ownsGesture = (target: EventTarget | null) => {
      if (!(target instanceof Element) || !root.contains(target)) return false;
      if (target.closest('header, dialog, input, textarea, select, [contenteditable="true"], [data-lenis-prevent], [role="slider"]')) return false;
      for (let node = target; node !== root && node.parentElement; node = node.parentElement) {
        const css = getComputedStyle(node);
        if (/(auto|scroll)/.test(css.overflowY) && node.scrollHeight > node.clientHeight + 1) return false;
        if (/(auto|scroll)/.test(css.overflowX) && node.scrollWidth > node.clientWidth + 1) return false;
      }
      return true;
    };
    const pull = (delta: number, target: EventTarget | null) => {
      if (!delta) return false;
      if (!active && !(delta < 0 && scrollY <= 1)) return false;
      if (blocked() || !ownsGesture(target)) return false;
      const firstPull = !active;
      if (firstPull) begin();
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      const now = performance.now();
      // Rubber-band resistance, independent of wheel/touch packet sizes.
      const distance = state.position * LIMIT / (GIVE * Math.max(1, LIMIT - state.position));
      const drag = Math.max(0, distance - delta);
      const next = GIVE * drag * LIMIT / (LIMIT + GIVE * drag);
      const velocity = Math.max(-650, Math.min(650, (next - state.position) / Math.max(16, now - state.time) * 1000));
      state.velocity = state.velocity * .65 + velocity * .35;
      state.time = now;
      state.position = next;
      if (!next) finish();
      // The first contact paints immediately; the rest coalesce per frame.
      else if (firstPull) paint(next);
      else if (!inputFrame) inputFrame = requestAnimationFrame(() => {
        inputFrame = 0;
        if (active) paint(state.position);
      });
      return true;
    };
    /** A stepped mouse wheel arrives in line mode (Firefox) or as large
     *  notches (~100 px in Chrome/Edge); trackpads send small pixel deltas.
     *  Browsers fill the legacy wheelDelta inconsistently, so it is not used. */
    const isSteppedWheel = (event: WheelEvent) => event.deltaMode !== 0 || Math.abs(event.deltaY) >= 60;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      // Once a pull is under way, keep following it (momentum included).
      if (!active && isSteppedWheel(event)) return;
      if (!event.cancelable || !pull(event.deltaY, event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      timer = setTimeout(release, 90);
    };
    const touchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) { touch = null; release(); return; }
      touch = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    };
    const touchMove = (event: TouchEvent) => {
      if (!touch || event.touches.length !== 1) return;
      const point = event.touches[0];
      const dy = touch.y - point.clientY;
      const dx = touch.x - point.clientX;
      touch = { x: point.clientX, y: point.clientY };
      if (Math.abs(dx) >= Math.abs(dy) || !event.cancelable || !pull(dy, event.target)) return;
      event.preventDefault();
    };
    const touchEnd = () => { touch = null; release(); };
    // A click or key mid-pull closes the stretch with the spring, never a jump.
    const settle = () => { if (active) release(); };
    window.addEventListener('wheel', wheel, { passive: false, capture: true });
    window.addEventListener('touchstart', touchStart, { passive: true });
    window.addEventListener('touchmove', touchMove, { passive: false });
    window.addEventListener('touchend', touchEnd);
    window.addEventListener('touchcancel', touchEnd);
    window.addEventListener('blur', finish);
    window.addEventListener('resize', finish);
    window.addEventListener('keydown', settle, true);
    document.addEventListener('click', settle, true);
    document.addEventListener('visibilitychange', finish);
    document.addEventListener('b2wide-entry-change', finish);
    return () => {
      finish();
      html.style.overscrollBehaviorY = previousOverscroll;
      delete root.dataset.edgeSpring;
      root.style.removeProperty('--edge-top');
      window.removeEventListener('wheel', wheel, true);
      window.removeEventListener('touchstart', touchStart);
      window.removeEventListener('touchmove', touchMove);
      window.removeEventListener('touchend', touchEnd);
      window.removeEventListener('touchcancel', touchEnd);
      window.removeEventListener('blur', finish);
      window.removeEventListener('resize', finish);
      window.removeEventListener('keydown', settle, true);
      document.removeEventListener('click', settle, true);
      document.removeEventListener('visibilitychange', finish);
      document.removeEventListener('b2wide-entry-change', finish);
    };
  }, [lenis]);

  return null;
}
