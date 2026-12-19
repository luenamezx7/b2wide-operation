import { ImageResponse } from 'next/og';
import { SITE_PALETTE } from '@/lib/brand-palette';
import { LOGO_B2_PATH, LOGO_B2_VIEWBOX } from '@/lib/brand-logo-paths';

export const dynamic = 'force-static';

export function GET() {
  // Google Search needs a square raster favicon at a stable, crawlable URL.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_B2_VIEWBOX}"><path fill="${SITE_PALETTE.cta}" stroke="${SITE_PALETTE.cta}" stroke-width="1.6" d="${LOGO_B2_PATH}"/></svg>`;

  return new ImageResponse(
    (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', background: `radial-gradient(circle at 75% 15%, ${SITE_PALETTE.border}, ${SITE_PALETTE.surface} 65%)` }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders the embedded SVG server-side. */}
        <img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`} width={168} height={168} alt="" />
      </div>
    ),
    { width: 192, height: 192, headers: { 'Cache-Control': 'public, max-age=86400' } },
  );
}
