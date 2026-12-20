import { cn } from '@/lib/utils';
import { BrandMark } from './BrandMark';
import styles from './BrandWordmark.module.css';

/** The b2wide lettering at display size; `shade` fills it with the closing's bottom-up grey-to-white gradient. */
export function BrandWordmark({ as: Tag = 'span', staticHeading = false, shade = false, className }: { as?: 'span' | 'h2'; staticHeading?: boolean; shade?: boolean; className?: string }) {
  return <Tag data-heading-static={staticHeading || undefined} className={cn(styles.wordmark, className)}>
    <BrandMark className={styles.art} fill={shade ? 'url(#b2wide-wordmark-shade)' : undefined}>
      {shade && <defs><linearGradient id="b2wide-wordmark-shade" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#c9cbd0" /><stop offset=".55" stopColor="#fff" /></linearGradient></defs>}
    </BrandMark>
    <span className="sr-only">b2wide</span>
  </Tag>;
}
