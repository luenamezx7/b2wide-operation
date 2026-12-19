"use client";

import { motionMedia } from '@/lib/motion-policy';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import { usePresentationActive } from '@/lib/use-presentation-active';
import { PerspectiveMarquee, type MarqueeLogo } from './ui/perspective-marquee';
import styles from './HeroToolsMarquee.module.css';

const logos: MarqueeLogo[] = [
  { name: 'ChatGPT', src: '/images/brands/chatgpt.svg' },
  { name: 'Claude', src: '/images/brands/claude.svg' },
  { name: 'Figma', src: '/images/brands/figma.svg' },
  { name: 'GitHub', src: '/images/brands/github.svg' },
];

function StaticLogos() {
  return <div className={styles.staticLogos} aria-hidden="true">
    {logos.map(logo => <Image key={logo.name} src={logo.src} alt="" width={76} height={76} />)}
  </div>;
}

const subscribeReduced = (callback: () => void) => {
  const media = motionMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
};
const subscribeVisibility = (callback: () => void) => {
  document.addEventListener('visibilitychange', callback);
  return () => document.removeEventListener('visibilitychange', callback);
};
const getReduced = () => motionMedia('(prefers-reduced-motion: reduce)').matches;
const getVisible = () => !document.hidden;

export function HeroToolsMarquee() {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [inView, setInView] = useState(false);
  const [width, setWidth] = useState(1200);
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, () => false);
  const visible = useSyncExternalStore(subscribeVisibility, getVisible, () => true);
  const presenting = usePresentationActive();
  const playing = inView && visible && !reduced && !presenting;

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const preloadObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNear(true); preloadObserver.disconnect(); }
    }, { rootMargin: '300px' });
    const visibilityObserver = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: .05 });
    const resizeObserver = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    preloadObserver.observe(element);
    visibilityObserver.observe(element);
    resizeObserver.observe(element);
    return () => { preloadObserver.disconnect(); visibilityObserver.disconnect(); resizeObserver.disconnect(); };
  }, []);

  return <div ref={ref} className={styles.marquee} data-hero-tools-marquee data-playing={playing}>
    <ul className="sr-only">{logos.map(logo => <li key={logo.name}>{logo.name}</li>)}</ul>
    <div className={styles.visual} aria-hidden="true">
      {near && !reduced
        ? <PerspectiveMarquee logos={logos} width={width} playing={playing} logoSize={width < 768 ? 48 : 76} />
        : <StaticLogos />}
    </div>
  </div>;
}
