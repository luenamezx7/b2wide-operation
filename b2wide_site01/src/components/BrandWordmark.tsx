import { cn } from '@/lib/utils';
import { LOGO_B2_PATH, LOGO_VIEWBOX, LOGO_WIDE_PATH } from '@/lib/brand-logo-paths';
import styles from './BrandWordmark.module.css';

/** The b2wide lettering at display size, with "wide" in the brand accent. */
export function BrandWordmark({ as: Tag = 'span', registered = false, staticHeading = false, className }: { as?: 'span' | 'h2'; registered?: boolean; staticHeading?: boolean; className?: string }) {
  return <Tag data-heading-static={staticHeading || undefined} className={cn(styles.wordmark, className)}>
    <svg className={styles.art} viewBox={LOGO_VIEWBOX} role="img" aria-label="B2WIDE" fill="currentColor">
      <path d={LOGO_B2_PATH} />
      <path d={LOGO_WIDE_PATH} className={styles.way} data-brand-way />
    </svg>
    {registered && <sup className={styles.registered} data-brand-registered aria-hidden="true">®</sup>}
  </Tag>;
}
