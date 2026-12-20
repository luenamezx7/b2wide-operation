import { LOGO_PATH, LOGO_VIEWBOX } from '@/lib/brand-logo-paths';

/** The b2wide lettering as inline SVG, filled with currentColor (or `fill`) so each surface keeps its own color. */
export function BrandMark({ className, fill = 'currentColor', children }: { className?: string; fill?: string; children?: React.ReactNode }) {
  return <svg className={className} viewBox={LOGO_VIEWBOX} aria-hidden="true" focusable="false">{children}<path fill={fill} d={LOGO_PATH} /></svg>;
}
