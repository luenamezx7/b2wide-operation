'use client';

import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { MetallicCta } from '@/components/ui/metallic-cta';
import { useCookieConsent } from '@/components/cookie-consent';
import styles from './FloatingCta.module.css';

/**
 * Phone-only call to action pinned to the bottom edge, in thumb reach. It waits until
 * the visitor has scrolled past the hero, steps aside for the cookie banner, and
 * leaves the footer uncovered.
 */
export function FloatingCta({ href, label }: { href: string; label: string }) {
  const { hasDecided } = useCookieConsent();
  const [pastHero, setPastHero] = useState(false);
  const [footerInView, setFooterInView] = useState(false);

  useEffect(() => {
    const update = () => setPastHero(window.scrollY > window.innerHeight * 0.6);
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const footer = document.querySelector('footer');
    const observer = footer ? new IntersectionObserver(([entry]) => setFooterInView(entry.isIntersecting)) : null;
    if (footer) observer!.observe(footer);
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update); observer?.disconnect(); };
  }, []);

  const shown = hasDecided && pastHero && !footerInView;
  return (
    <div className={styles.dock} data-floating-cta data-shown={shown} inert={!shown}>
      <MetallicCta href={href} target="_blank" rel="noopener noreferrer" className={styles.cta}>
        <MessageCircle size={18} aria-hidden="true" />{label}
      </MetallicCta>
    </div>
  );
}

export default FloatingCta;
