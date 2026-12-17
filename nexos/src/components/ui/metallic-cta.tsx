'use client';

import { forwardRef, useEffect, useRef, useState, type AnchorHTMLAttributes, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { MetallicShaderMount, type MetallicShaderUniforms } from './metallic-button';
import styles from './metallic-cta.module.css';

/** Site pink (#ff3f9f) run through the shared metallic shader: dark rose bands, white sheen. */
const PINK_METAL: MetallicShaderUniforms = {
  colorBack: '#c81a72', colorTint: '#ffe3f1', repetition: 4, softness: 0.5, angle: 45,
  scale: 8, distortion: 0, shiftRed: 0.3, shiftBlue: 0,
};
const SPEED = { idle: 0.35, hover: 0.9, press: 1.6 };

export interface MetallicCtaProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children: ReactNode;
  /** `icon` is a square control for an icon-only action; give it an aria-label. */
  shape?: 'pill' | 'icon';
}

/**
 * A raised pink pill whose rim is a live metallic ring (WebGL), with a ripple on press.
 * It renders a real link, so it works as the WhatsApp call to action anywhere.
 */
export const MetallicCta = forwardRef<HTMLAnchorElement, MetallicCtaProps>(function MetallicCta({ href, children, shape = 'pill', className, onPointerDown, ...props }, forwardedRef) {
  const rimRef = useRef<HTMLSpanElement>(null);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; size: number }[]>([]);

  useEffect(() => {
    const rim = rimRef.current;
    const link = rim?.parentElement;
    if (!rim || !link) return;
    let mount: MetallicShaderMount | null = null, visible = false, hovered = false, pressed = false;
    let idle: number | undefined;
    const speed = () => (pressed ? SPEED.press : hovered ? SPEED.hover : SPEED.idle);
    const cancelIdle = () => {
      if (idle === undefined) return;
      if ('cancelIdleCallback' in window) window.cancelIdleCallback(idle); else clearTimeout(idle);
      idle = undefined;
    };
    const sync = () => {
      if (!visible || document.hidden) { cancelIdle(); mount?.setSpeed(0); return; }
      if (mount) { mount.setSpeed(speed()); return; }
      if (idle !== undefined) return;
      const start = () => {
        idle = undefined;
        if (!visible || document.hidden || mount) return;
        mount = new MetallicShaderMount(rim, PINK_METAL, speed());
        rim.dataset.renderMode = 'webgl';
      };
      idle = typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(start, { timeout: 2000 }) : window.setTimeout(start, 600);
    };
    const on = (fn: () => void) => () => { fn(); sync(); };
    const events: [string, EventListener][] = [
      ['pointerenter', on(() => { hovered = true; })], ['pointerleave', on(() => { hovered = false; pressed = false; })],
      ['pointerdown', on(() => { pressed = true; })], ['pointerup', on(() => { pressed = false; })], ['pointercancel', on(() => { pressed = false; })],
      ['focus', on(() => { hovered = true; })], ['blur', on(() => { hovered = false; })],
    ];
    for (const [name, listener] of events) link.addEventListener(name, listener);
    // A hidden copy (display: none at this breakpoint) never intersects, so it never takes a GPU context.
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(rim);
    document.addEventListener('visibilitychange', sync);
    return () => {
      cancelIdle(); observer.disconnect(); mount?.dispose(); mount = null;
      for (const [name, listener] of events) link.removeEventListener(name, listener);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  const press = (event: ReactPointerEvent<HTMLAnchorElement>) => {
    onPointerDown?.(event);
    const box = event.currentTarget.getBoundingClientRect();
    const size = Math.max(box.width, box.height) * 2;
    const id = event.timeStamp;
    setRipples(list => [...list.slice(-2), { id, x: event.clientX - box.left, y: event.clientY - box.top, size }]);
  };

  return (
    <a ref={forwardedRef} href={href} className={cn(styles.cta, shape === 'icon' && styles.icon, className)} data-metallic-cta onPointerDown={press} {...props}>
      <span ref={rimRef} className={styles.rim} data-render-mode="css" aria-hidden="true" />
      <span className={styles.face} aria-hidden="true">
        {ripples.map(r => <span key={r.id} className={styles.ripple} style={{ left: r.x, top: r.y, width: r.size, height: r.size }} onAnimationEnd={() => setRipples(list => list.filter(item => item.id !== r.id))} />)}
      </span>
      <span className={styles.label}>{children}</span>
    </a>
  );
});

export default MetallicCta;
