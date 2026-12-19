/**
 * Product policy: ship the full authored motion on every device. Weak PCs often have
 * Windows animation effects off, which browsers report as prefers-reduced-motion.
 * The CSS side lives in scripts/postcss-full-motion.cjs.
 */
export const FULL_MOTION = true;

/** matchMedia with the motion preference resolved by the policy above. */
export function motionMedia(query: string): MediaQueryList {
  if (!FULL_MOTION) return window.matchMedia(query);
  return window.matchMedia(query
    .replace(/\(prefers-reduced-motion:\s*no-preference\)/g, '(min-width: 0px)')
    .replace(/\(prefers-reduced-motion:\s*reduce\)/g, '(max-width: 0px)'));
}
