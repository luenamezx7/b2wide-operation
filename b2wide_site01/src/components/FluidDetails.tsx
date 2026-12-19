'use client';

import { motionMedia } from '@/lib/motion-policy';
import { useEffect } from 'react';

/**
 * Every <details> drawer opens and closes fluidly. Browsers with `interpolate-size` do it in CSS
 * (globals.css); this covers the others (Safari, Firefox) without replacing native semantics.
 */
export function FluidDetails() {
  useEffect(() => {
    if (CSS.supports('interpolate-size', 'allow-keywords')) return;
    const running = new WeakMap<HTMLDetailsElement, { animation: Animation; opening: boolean }>();
    const timing = { duration: 260, easing: 'cubic-bezier(.22, 1, .36, 1)' };

    function toggle(details: HTMLDetailsElement, open: boolean) {
      const from = details.offsetHeight;
      running.get(details)?.animation.cancel();
      details.open = true;
      const full = details.offsetHeight;
      details.open = false;
      const closed = details.offsetHeight;
      details.open = true;
      details.style.overflow = 'hidden';
      const animation = details.animate({ height: [`${from}px`, `${open ? full : closed}px`] }, timing);
      running.set(details, { animation, opening: open });
      animation.onfinish = () => { details.open = open; details.style.overflow = ''; running.delete(details); };
    }

    function onClick(event: MouseEvent) {
      const summary = (event.target as Element).closest?.('summary');
      const details = summary?.parentElement;
      if (!(details instanceof HTMLDetailsElement) || event.defaultPrevented || motionMedia('(prefers-reduced-motion: reduce)').matches) return;
      event.preventDefault();
      const open = !(running.get(details)?.opening ?? details.open);
      // An exclusive `name` group would snap siblings shut, so take it over.
      if (details.name) { details.dataset.group = details.name; details.removeAttribute('name'); }
      if (open && details.dataset.group) {
        document.querySelectorAll<HTMLDetailsElement>('details[open]').forEach(other => {
          if (other !== details && (other.dataset.group || other.name) === details.dataset.group) {
            if (other.name) { other.dataset.group = other.name; other.removeAttribute('name'); }
            toggle(other, false);
          }
        });
      }
      toggle(details, open);
    }

    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  return null;
}
