import { cn } from '@/lib/utils';
import styles from './BrandWordmark.module.css';

/** The b2wide lettering at display size. */
export function BrandWordmark({ as: Tag = 'span', staticHeading = false, className }: { as?: 'span' | 'h2'; staticHeading?: boolean; className?: string }) {
  return <Tag data-heading-static={staticHeading || undefined} className={cn(styles.wordmark, className)}>
    b2wide
  </Tag>;
}
