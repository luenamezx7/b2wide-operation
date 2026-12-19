'use client';

import { useEffect, useState } from 'react';
import GradualBlur from '../ui/GradualBlur';
import { usePresentationActive } from '@/lib/use-presentation-active';

/**
 * A narrow, persistent viewport edge. No scroll listeners or hit targets.
 *
 * The edge hints that more content follows, so it fades away once the brand
 * closing (the end of the page) is on screen: the wordmark reads sharp, and the
 * GPU no longer re-blurs eight bands while the bottom edge spring moves it.
 */
export function LandingPageBlur() {
  const entryOpen = usePresentationActive();
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    if (entryOpen) return;
    const end = document.getElementById('brand-closing');
    if (!end || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setAtEnd(entry.isIntersecting), { threshold: .25 });
    observer.observe(end);
    return () => observer.disconnect();
  }, [entryOpen]);

  if (entryOpen) return null;
  return <GradualBlur target="page" position="bottom" height="clamp(80px, 13svh, 128px)"
    // Eight bands ramping to ~26px over a taller edge: strong, but still gradual.
    strength={2.2} layers={8} curve="ease-in" exponential={false}
    zIndex={35} className="landing-edge-blur"
    style={atEnd ? { opacity: 0, visibility: 'hidden', transition: 'opacity 320ms ease, visibility 0s 320ms' } : { transition: 'opacity 320ms ease' }} />;
}
