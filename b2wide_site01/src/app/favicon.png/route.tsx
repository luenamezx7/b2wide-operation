import { ImageResponse } from 'next/og';
import { SITE_PALETTE } from '@/lib/brand-palette';

export const dynamic = 'force-static';

export function GET() {
  // Google Search needs a square raster favicon at a stable, crawlable URL.

  return new ImageResponse(
    (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', background: `radial-gradient(circle at 75% 15%, ${SITE_PALETTE.border}, ${SITE_PALETTE.surface} 65%)` }}>
        <span style={{ fontSize: 48, color: SITE_PALETTE.cta, fontWeight: 700 }}>b2wide</span>
      </div>
    ),
    { width: 192, height: 192, headers: { 'Cache-Control': 'public, max-age=86400' } },
  );
}
