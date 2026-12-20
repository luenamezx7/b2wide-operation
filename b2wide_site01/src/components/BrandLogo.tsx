import { cn } from '@/lib/utils';
import { BrandMark } from './BrandMark';
import styles from './BrandLogo.module.css';

export function BrandLogo({ surface = 'dark', className }: { surface?: 'dark' | 'auto' | 'page'; className?: string }) {
  return <span className={cn(styles.root, className)} data-surface={surface}><BrandMark className={styles.mark} /><span className="sr-only">b2wide</span></span>;
}
