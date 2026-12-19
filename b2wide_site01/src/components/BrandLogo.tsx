import { cn } from '@/lib/utils';
import styles from './BrandLogo.module.css';

export function BrandLogo({ surface = 'dark', className }: { surface?: 'dark' | 'auto' | 'page'; className?: string }) {
  return <span className={cn(styles.root, className)} data-surface={surface}>b2wide</span>;
}
