/** The B2WIDE cube-face "b" symbol, stroked in currentColor so it follows the wordmark's color. */
export function BrandSymbol({ className }: { className?: string }) {
  return <svg className={className} viewBox="-110.6 -124 221.2 248" aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" strokeWidth="18" strokeLinejoin="round" strokeLinecap="round">
      <path d="M0,-100 L86.6,-50 L86.6,50 L0,100 L-86.6,50 L-86.6,-50 Z" />
      <path d="M-86.6,-50 L0,0 L86.6,-50" />
      <path d="M0,0 L0,100" />
      <path d="M-86.6,50 L-48,8 L-24,34 L0,14" />
    </g>
  </svg>;
}
