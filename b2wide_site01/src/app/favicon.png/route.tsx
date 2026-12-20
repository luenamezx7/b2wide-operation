import { ImageResponse } from 'next/og';
import { LOGO_B2_PATH, LOGO_B2_VIEWBOX } from '@/lib/brand-logo-paths';
import { SITE_PALETTE } from '@/lib/brand-palette';

export const dynamic = 'force-static';

export function GET() {
  // Google Search needs a square raster favicon at a stable, crawlable URL.

  return new ImageResponse(
    (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', borderRadius: 44, background: `radial-gradient(circle at 75% 15%, ${SITE_PALETTE.border}, ${SITE_PALETTE.surface} 65%)` }}>
        <svg viewBox={LOGO_B2_VIEWBOX} width={150} height={150}><path fill="#fff" d={LOGO_B2_PATH} /></svg>
      </div>
    ),
    { width: 192, height: 192, headers: { 'Cache-Control': 'public, max-age=86400' } },
  );
}
