import { ImageResponse } from 'next/og';
import { SITE_PALETTE } from '@/lib/brand-palette';
import { config } from '@/config';
import { LOGO_B2_PATH, LOGO_VIEWBOX, LOGO_WIDE_PATH } from '@/lib/brand-logo-paths';

export const dynamic = 'force-static';

export function GET() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_VIEWBOX}"><path fill="${SITE_PALETTE.ink}" d="${LOGO_B2_PATH}${LOGO_WIDE_PATH}"/></svg>`;
  const logo = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  return new ImageResponse(
    (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', padding: '64px 72px', background: SITE_PALETTE.background, color: SITE_PALETTE.ink }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 28 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders the embedded SVG server-side. */}
          <img src={logo} width={292} height={60} alt="B2WIDE" />
          <span style={{ color: SITE_PALETTE.highlight }}>Performance e Escala</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 68, fontWeight: 700, lineHeight: 1.1 }}>
          <span>Mais clareza para gerir.</span>
          <span style={{ color: SITE_PALETTE.highlight }}>Mais organização para crescer.</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, borderTop: `1px solid ${SITE_PALETTE.border}`, paddingTop: 24, fontSize: 24 }}>
          <span>Gestão · Atendimento · Presença digital · NFC + QR Code</span>
          <span style={{ fontSize: 20, color: SITE_PALETTE.muted }}>{config.brand.tagline}</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
