'use client';

import { motionMedia } from '@/lib/motion-policy';
import { useEffect, useRef } from 'react';
import Image from 'next/image';
import landscape from '../../images/vv2tech.jpg';
import styles from './HeroBackground.module.css';

/** Share of the scroll distance the landscape lags behind the content. */
const LAG = .35;

export function HeroBackground() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const background = ref.current;
    if (!background) return;
    const reduced = motionMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let onScreen = true;
    const apply = () => {
      frame = 0;
      const scrolled = Math.min(Math.max(window.scrollY, 0), background.parentElement!.offsetHeight);
      background.style.setProperty('--hero-parallax', `${reduced.matches ? 0 : scrolled * LAG}px`);
    };
    const schedule = () => { if (onScreen) frame ||= requestAnimationFrame(apply); };
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      // One last write on the way out leaves the landscape where a fast fling ended.
      frame ||= requestAnimationFrame(apply);
    });
    observer.observe(background);
    apply();
    window.addEventListener('scroll', schedule, { passive: true });
    reduced.addEventListener('change', schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      reduced.removeEventListener('change', schedule);
    };
  }, []);
  return <div ref={ref} className={styles.background} data-hero-background aria-hidden="true">
    {/* Cover crops this wide image inside a tall card, so ask for more than the viewport width. */}
    <Image src={landscape} alt="" fill preload sizes="(max-width: 767px) 400vw, 125vw" className={styles.image} />
    <div className={styles.shade} />
  </div>;
}
