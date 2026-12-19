'use client';

import { motionMedia } from '@/lib/motion-policy';
import { useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties, type RefObject } from 'react';
import { springValue } from 'motion';
import { edgeSpringPhysics } from '@/lib/edge-spring';

import './GradualBlur.css';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const CURVES = {
  linear: (t: number) => t,
  bezier: (t: number) => t * t * (3 - 2 * t),
  'ease-in': (t: number) => t * t,
  'ease-out': (t: number) => 1 - (1 - t) * (1 - t),
  'ease-in-out': (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
};

const DIRECTIONS = { top: 'to top', bottom: 'to bottom', left: 'to left', right: 'to right' };

const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1);

const toLength = (value: string | number) =>
  typeof value === 'number' ? `${value}px` : value;

const toTime = (value: string | number) =>
  typeof value === 'number' ? `${value}s` : value;

const findScroller = (
  container: GradualBlurProps['container'],
  root: HTMLElement,
  target: string,
  vertical: boolean
): Element | Window | null => {
  if (container) {
    if (typeof container === 'string') return document.querySelector(container);
    return 'current' in container ? container.current : container;
  }
  if (target === 'page') return window;
  const parent = root.parentElement;
  if (!parent) return null;
  const scrolls = (node: Element) => {
    const style = getComputedStyle(node);
    return /(auto|scroll|overlay)/.test(vertical ? style.overflowY : style.overflowX);
  };
  const sibling = Array.from(parent.children).find((child) => child !== root && scrolls(child));
  return sibling || (scrolls(parent) ? parent : null);
};

export type GradualBlurPosition = keyof typeof DIRECTIONS;
export type GradualBlurCurve = keyof typeof CURVES;

export interface GradualBlurProps {
  position?: GradualBlurPosition;
  target?: 'parent' | 'page';
  height?: string | number;
  width?: string | number;
  strength?: number;
  layers?: number;
  curve?: GradualBlurCurve;
  exponential?: boolean;
  opacity?: number;
  saturation?: number;
  tint?: string;
  /** Subtle luminance lift and a soft colored wash, from 0 (off) to 1. */
  bloom?: number;
  bloomColor?: string;
  autoHide?: boolean;
  /** Independent physical response to page scrolling at the top/bottom edge. */
  scrollSpring?: boolean;
  container?: Element | string | RefObject<Element | null> | null;
  hoverIntensity?: number;
  duration?: number | string;
  easing?: string;
  zIndex?: number;
  className?: string;
  style?: CSSProperties;
}

export default function GradualBlur({
  position = 'bottom',
  target = 'parent',
  height = '6rem',
  width,
  strength = 2,
  layers = 8,
  curve = 'linear',
  exponential = true,
  opacity = 1,
  saturation = 1,
  tint = 'transparent',
  bloom = 0,
  bloomColor = 'var(--visor-lilac, #ffaad8)',
  autoHide = false,
  scrollSpring = false,
  container,
  hoverIntensity = 1,
  duration = 0.3,
  easing = 'ease-out',
  zIndex = 1000,
  className = '',
  style,
}: GradualBlurProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const edge = DIRECTIONS[position] ? position : 'bottom';
  const vertical = edge === 'top' || edge === 'bottom';

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !scrollSpring || target !== 'page' || !vertical) return;
    const preference = motionMedia('(prefers-reduced-motion: reduce)');
    // Each mounted edge owns its position and velocity; scrolling never renders React.
    const depth = springValue<number>(0, edgeSpringPhysics);
    const unsubscribe = depth.on('change', value => {
      root.style.transform = `scaleY(${1 + value / 100})`;
    });
    let previousY = window.scrollY;
    let previousTime = performance.now();
    let release: ReturnType<typeof setTimeout> | undefined;
    const reset = () => {
      clearTimeout(release);
      depth.jump(0);
      previousY = window.scrollY;
      previousTime = performance.now();
    };
    const onScroll = () => {
      const now = performance.now();
      const y = window.scrollY;
      const velocity = (y - previousY) / Math.max(now - previousTime, 16);
      previousY = y;
      previousTime = now;
      if (preference.matches || document.hidden) return;
      const towardsEdge = edge === 'top' ? -velocity : velocity;
      depth.set(Math.min(Math.max(towardsEdge * 6, 0), 18));
      clearTimeout(release);
      release = setTimeout(() => depth.set(0), 90);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    preference.addEventListener('change', reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      clearTimeout(release);
      window.removeEventListener('scroll', onScroll);
      preference.removeEventListener('change', reset);
      document.removeEventListener('visibilitychange', reset);
      unsubscribe();
      depth.destroy();
      root.style.removeProperty('transform');
    };
  }, [scrollSpring, target, vertical, edge]);

  const stack = useMemo(() => {
    const count = Math.min(Math.max(Math.round(layers) || 1, 1), 16);
    const shape = CURVES[curve] || CURVES.linear;
    const maxBlur = Math.max(strength, 0) * 12;
    const boost = Math.pow(Math.max(saturation, 0), 1 / count);
    const bloomAmount = clamp01(bloom);
    const brightness = Math.pow(1 + bloomAmount, 1 / count);
    const fade = `${toTime(duration)} ${easing}`;
    const direction = DIRECTIONS[edge];
    const steps: CSSProperties[] = [];
    for (let i = 0; i < count; i++) {
      const t = shape((i + 1) / count);
      const radius = maxBlur * (exponential ? Math.pow(2, count * (t - 1)) : t);
      const filter = [
        `blur(calc(${radius.toFixed(3)}px * var(--gradual-blur-reveal, 1) * var(--gradual-blur-hover, 1)))`,
        boost !== 1 ? `saturate(calc(1 + ${(boost - 1).toFixed(4)} * var(--gradual-blur-reveal, 1)))` : '',
        bloomAmount > 0 ? `brightness(calc(1 + ${(brightness - 1).toFixed(4)} * var(--gradual-blur-reveal, 1)))` : '',
      ]
        .filter(Boolean)
        .join(' ');
      // Overlapping bands crossfade between radii, rather than leaving each
      // weaker layer active all the way to the edge. The last bands stay opaque
      // at the outer edge so sharp details cannot leak through the strongest blur.
      // A backdrop filter costs as much as its box, so each layer covers only the
      // band its mask reveals; stops are expressed relative to that band.
      const from = i / count;
      const size = Math.min((i + 3) / count, 1) - from;
      const at = (k: number) => `${((((i + k) / count - from) / size) * 100).toFixed(2)}%`;
      const stops = [`transparent ${at(0)}`, `#000 ${at(1)}`];
      if (i + 2 <= count) stops.push(`#000 ${at(2)}`);
      if (i + 3 <= count) stops.push(`transparent ${at(3)}`);
      const start = `${(from * 100).toFixed(3)}%`;
      const length = `${(size * 100).toFixed(3)}%`;
      const band: CSSProperties =
        edge === 'bottom' ? { left: 0, right: 0, top: start, height: length }
        : edge === 'top' ? { left: 0, right: 0, bottom: start, height: length }
        : edge === 'right' ? { top: 0, bottom: 0, left: start, width: length }
        : { top: 0, bottom: 0, right: start, width: length };
      const mask = `linear-gradient(${direction}, ${stops.join(', ')})`;
      steps.push({
        position: 'absolute',
        ...band,
        borderRadius: 'inherit',
        backdropFilter: filter,
        WebkitBackdropFilter: filter,
        maskImage: mask,
        WebkitMaskImage: mask,
        opacity,
        transition: `backdrop-filter ${fade}, -webkit-backdrop-filter ${fade}`,
      });
    }
    const stops = Array.from({ length: 9 }, (_, k) => {
      const u = k / 8;
      const t = shape(u);
      const alpha = t * t * t * (t * (t * 6 - 15) + 10);
      return `rgba(0, 0, 0, ${alpha.toFixed(3)}) ${(u * 100).toFixed(1)}%`;
    }).join(', ');
    const tintMask = `linear-gradient(${direction}, ${stops})`;
    const wash: CSSProperties | null =
      tint && tint !== 'transparent'
        ? {
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            background: tint,
            maskImage: tintMask,
            WebkitMaskImage: tintMask,
            opacity: 'calc(var(--gradual-blur-reveal, 1) * min(var(--gradual-blur-hover, 1), 1))',
            transition: `opacity ${fade}`,
          }
        : null;
    // A smooth gradient adds bloom without another large blur/filter pass.
    const glow: CSSProperties | null = bloomAmount > 0 ? {
      position: 'absolute',
      inset: 0,
      borderRadius: 'inherit',
      background: `linear-gradient(${direction}, transparent 0%, color-mix(in srgb, ${bloomColor} 35%, transparent) 55%, ${bloomColor} 100%)`,
      maskImage: tintMask,
      WebkitMaskImage: tintMask,
      opacity: `calc(${bloomAmount} * var(--gradual-blur-reveal, 1) * min(var(--gradual-blur-hover, 1), 1.35))`,
      transition: `opacity ${fade}`,
    } : null;
    return { steps, wash, glow };
  }, [
    layers,
    curve,
    strength,
    exponential,
    saturation,
    duration,
    easing,
    edge,
    opacity,
    tint,
    bloom,
    bloomColor,
  ]);

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    if (!autoHide) {
      root.style.removeProperty('--gradual-blur-reveal');
      return undefined;
    }
    const scroller = findScroller(container, root, target, vertical);
    if (!scroller) return undefined;
    const element = scroller instanceof Element ? scroller : null;
    if (!element && scroller !== window) return undefined;
    const start = edge === 'top' || edge === 'left';

    const update = () => {
      const page = document.documentElement;
      const offset = element
        ? vertical
          ? element.scrollTop
          : element.scrollLeft
        : vertical
          ? window.scrollY
          : window.scrollX;
      const limit = element
        ? vertical
          ? element.scrollHeight - element.clientHeight
          : element.scrollWidth - element.clientWidth
        : vertical
          ? page.scrollHeight - window.innerHeight
          : page.scrollWidth - window.innerWidth;
      const box = root.getBoundingClientRect();
      const reach = Math.max(vertical ? box.height : box.width, 1);
      const room = start ? offset : limit - offset;
      root.style.setProperty('--gradual-blur-reveal', clamp01(room / reach).toFixed(3));
    };

    update();
    const source = element ?? window;
    source.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    if (observer) {
      observer.observe(element ?? document.documentElement);
      if (element?.firstElementChild) observer.observe(element.firstElementChild);
    }
    return () => {
      source.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      observer?.disconnect();
      root.style.removeProperty('--gradual-blur-reveal');
    };
  }, [autoHide, container, target, edge, vertical]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || hoverIntensity === 1) return undefined;
    let frame = 0;
    let inside = false;
    let point: { x: number; y: number } | null = null;

    const check = () => {
      frame = 0;
      if (!point) return;
      const box = root.getBoundingClientRect();
      const now =
        point.x >= box.left &&
        point.x <= box.right &&
        point.y >= box.top &&
        point.y <= box.bottom;
      if (now === inside) return;
      inside = now;
      root.style.setProperty('--gradual-blur-hover', inside ? String(Math.max(hoverIntensity, 0)) : '1');
    };

    const onMove = (event: PointerEvent) => {
      point = { x: event.clientX, y: event.clientY };
      if (!frame) frame = requestAnimationFrame(check);
    };

    const onLeave = () => {
      point = null;
      inside = false;
      root.style.setProperty('--gradual-blur-hover', '1');
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      root.style.removeProperty('--gradual-blur-hover');
    };
  }, [hoverIntensity]);

  const depth = toLength(vertical ? height : width ?? height);
  const span = vertical && width != null ? toLength(width) : null;

  const rounded = target !== 'page' && !span;
  const corner = (a: string, b: string) =>
    rounded && (edge === a || edge === b) ? 'inherit' : undefined;

  const rootStyle: CSSProperties = {
    position: target === 'page' ? 'fixed' : 'absolute',
    zIndex,
    borderTopLeftRadius: corner('top', 'left'),
    borderTopRightRadius: corner('top', 'right'),
    borderBottomLeftRadius: corner('bottom', 'left'),
    borderBottomRightRadius: corner('bottom', 'right'),
    top: edge === 'bottom' ? undefined : 0,
    bottom: edge === 'top' ? undefined : 0,
    left: edge === 'right' ? undefined : 0,
    right: edge === 'left' ? undefined : 0,
    height: vertical ? depth : undefined,
    width: vertical ? (span ?? undefined) : depth,
    marginInline: span ? 'auto' : undefined,
    transformOrigin: scrollSpring && vertical ? `center ${edge}` : undefined,
    ...style,
  };

  return (
    <div
      ref={rootRef}
      className={`gradual-blur ${className}`.trim()}
      style={rootStyle}
      aria-hidden="true"
      data-position={edge}
    >
      {stack.steps.map((layer, index) => (
        <div key={index} data-gradual-blur-layer style={layer} />
      ))}
      {stack.wash && <div className="gradual-blur-tint" style={stack.wash} />}
      {stack.glow && <div className="gradual-blur-bloom" style={stack.glow} />}
    </div>
  );
}
