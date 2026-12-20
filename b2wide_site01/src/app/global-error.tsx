'use client';

import { LOGO_PATH, LOGO_VIEWBOX } from '@/lib/brand-logo-paths';

/** Last resort when the root layout itself fails: no providers, no stylesheet, so everything is inline. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, minHeight: '100svh', display: 'grid', placeItems: 'center', background: '#000', color: '#f8f8fa', fontFamily: 'Satoshi, Arial, Helvetica, sans-serif', textAlign: 'center', padding: 24 }}>
        <main>
          <svg viewBox={LOGO_VIEWBOX} width={150} height={29} aria-hidden="true"><path fill="currentColor" d={LOGO_PATH} /></svg><span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>b2wide</span>
          <h1 style={{ fontSize: 'clamp(28px, 6vw, 44px)', letterSpacing: '-.03em', margin: '16px 0 8px' }}>Algo saiu do eixo.</h1>
          <p style={{ color: '#babac2', margin: '0 0 24px' }}>Tivemos um problema ao carregar o site. Tente novamente em instantes.</p>
          <button type="button" onClick={reset} style={{ minHeight: 44, padding: '10px 22px', border: '1px solid #22a7ff', borderRadius: 999, background: '#22a7ff', color: '#0b0b0c', font: '700 14px Satoshi, Arial, sans-serif', cursor: 'pointer' }}>Tentar novamente</button>
        </main>
      </body>
    </html>
  );
}
