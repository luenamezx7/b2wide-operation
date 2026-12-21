'use client';

import type { ComponentProps } from 'react';
import { useSectionScroll } from './SmoothScrollProvider';

/** Secondary "conversar sobre…" CTAs scroll back to the hero, whose main button opens the diagnostic quiz. */
export function HeroLink({ onClick, ...props }: ComponentProps<'a'>) {
  const scrollToSection = useSectionScroll();
  return <a {...props} href="#hero" onClick={event => { onClick?.(event); if (event.defaultPrevented) return; event.preventDefault(); scrollToSection('#hero'); }} />;
}
