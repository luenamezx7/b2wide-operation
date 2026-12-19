import { cn } from '@/lib/utils';
import styles from './BrandLogo.module.css';
import { BrandSymbol } from './BrandSymbol';

/**
 * The B2WIDE lockup wordmark, identical in every header and footer.
 * Both artworks are drawn in the SVG itself, so no CSS filter should ever touch them
 * (`data-brand-lockup` opts out of the legacy invert rules).
 */
export function BrandLogo({ surface = 'dark', className }: { surface?: 'dark' | 'auto' | 'page'; className?: string }) {
  return <span className={cn(styles.root, className)} data-surface={surface}>
    <BrandSymbol className={styles.symbol} />
    {/* eslint-disable-next-line @next/next/no-img-element -- vector logo, nothing for next/image to optimize. */}
    <img className={cn(styles.logo, styles.onLight)} src="/b2wide-header-clara.svg" alt="" width={127} height={26} decoding="async" data-brand-lockup />
    {/* eslint-disable-next-line @next/next/no-img-element -- vector logo, nothing for next/image to optimize. */}
    <img className={cn(styles.logo, styles.onDark)} src="/b2wide-header-escura.svg" alt="" width={127} height={26} decoding="async" data-brand-lockup />
  </span>;
}
