'use client';

import { useSyncExternalStore } from 'react';
import { motionMedia } from '@/lib/motion-policy';

const query = '(prefers-reduced-motion: reduce)';
const subscribe = (notify: () => void) => {
  const media = motionMedia(query);
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
};
const snapshot = () => motionMedia(query).matches;

/** SSR-safe. Follows the product motion policy, not the raw OS preference. */
export function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
