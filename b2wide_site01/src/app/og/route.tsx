import { ImageResponse } from 'next/og';
import { LOGO_PATH, LOGO_VIEWBOX } from '@/lib/brand-logo-paths';
import { SITE_PALETTE } from '@/lib/brand-palette';
import { config } from '@/config';

export const dynamic = 'force-static';

export function GET() {
  return new ImageResponse(
    (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', padding: '64px 72px', background: SITE_PALETTE.background, color: SITE_PALETTE.ink }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 28 }}>
          <svg viewBox={LOGO_VIEWBOX} width={240} height={46}><path fill={SITE_PALETTE.ink} d={LOGO_PATH} /></svg>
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
