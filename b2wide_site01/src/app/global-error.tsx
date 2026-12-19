'use client';

/** Last resort when the root layout itself fails: no providers, no stylesheet, so everything is inline. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, minHeight: '100svh', display: 'grid', placeItems: 'center', background: '#000', color: '#f8f8fa', fontFamily: 'Satoshi, Arial, Helvetica, sans-serif', textAlign: 'center', padding: 24 }}>
        <main>
          {/* eslint-disable-next-line @next/next/no-img-element -- plain markup: the app shell is unavailable here. */}
          <img src="/b2wide-header-escura.svg" alt="B2WIDE" width={175} height={36} />
          <h1 style={{ fontSize: 'clamp(28px, 6vw, 44px)', letterSpacing: '-.03em', margin: '16px 0 8px' }}>Algo saiu do eixo.</h1>
          <p style={{ color: '#babac2', margin: '0 0 24px' }}>Tivemos um problema ao carregar o site. Tente novamente em instantes.</p>
          <button type="button" onClick={reset} style={{ minHeight: 44, padding: '10px 22px', border: '1px solid #ff3f9f', borderRadius: 999, background: '#ff3f9f', color: '#0b0b0c', font: '700 14px Satoshi, Arial, sans-serif', cursor: 'pointer' }}>Tentar novamente</button>
        </main>
      </body>
    </html>
  );
}
