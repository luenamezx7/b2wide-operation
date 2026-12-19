import type { ReactNode } from 'react';
import styles from './AuthShell.module.css';

/**
 * Superfície das telas de acesso e do portal: paisagem estática (já tratada no
 * arquivo, sem filtro em tempo real) e uma folha de vidro escuro que encosta
 * na borda inferior. `fixed` ocupa a janela sem rolar a página; `scroll`
 * deixa a página rolar com o fundo parado.
 *
 * Imagens: o login (`fixed`) usa a figura no cubo (`public/media/auth-figure-*.webp`,
 * gerada por scripts/build-auth-figure.mjs): fundo do celular/tablet e vitrine do
 * desktop. As páginas roláveis usam a paisagem (`auth-landscape-*.webp`).
 */
export function AuthShell({ mode, header, children }: { mode: 'fixed' | 'scroll'; header?: ReactNode; children: ReactNode }) {
  return <div className={styles.shell} data-client-portal data-portal-theme="dark" data-auth-shell={mode}>
    <div className={styles.backdrop} data-auth-backdrop aria-hidden="true">
      {mode === 'fixed' ? <picture>
        {/* Até 1023px a figura é o fundo, num recorte vertical com a cabeça acima da folha; no desktop o fundo some e ela vai para a vitrine. */}
        {/* Desktop: fundo escondido; um GIF vazio evita baixar o recorte do celular à toa. */}
        <source media="(min-width: 1024px)" srcSet="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />
        <source media="(min-width: 768px)" srcSet="/media/auth-figure-tablet.webp" type="image/webp" />
        <source media="(max-width: 767px)" srcSet="/media/auth-figure-mobile.webp" type="image/webp" />
        <img src="/media/auth-figure-mobile.webp" alt="" width={900} height={1600} fetchPriority="high" decoding="async" className={`${styles.image} ${styles.figure}`} />
      </picture> : <picture>
        <source media="(max-width: 767px)" srcSet="/media/auth-landscape-mobile.webp" type="image/webp" />
        <source srcSet="/media/auth-landscape-1600.webp 1600w, /media/auth-landscape-2560.webp 2560w" sizes="100vw" type="image/webp" />
        {/* Fundo decorativo e estático: <picture> escolhe o recorte do celular sem o carregador do next/image. */}
        <img src="/media/auth-landscape-1600.webp" alt="" width={1600} height={893} fetchPriority="high" decoding="async" className={styles.image} />
      </picture>}
      <div className={styles.shade} />
    </div>
    {mode === 'fixed' && <aside className={styles.showcase} aria-label="Sobre a B2WIDE">
      {/* Vitrine do desktop. lazy = o celular, que não mostra a vitrine, não baixa. */}
      <img src="/media/auth-figure-1600.webp" srcSet="/media/auth-figure-1600.webp 1600w, /media/auth-figure-2400.webp 2400w" sizes="50vw" alt="" width={1600} height={1200} loading="lazy" decoding="async" className={`${styles.image} ${styles.showcaseImage}`} />
      <div className={styles.showcaseText}>
        <p className={styles.eyebrow}>B2WIDE</p>
        <h2 className={styles.showcaseTitle}>Mais clareza para gerir.</h2>
        <p>Organização do negócio, atendimento, sites, portfólios, cardápios digitais e placas NFC com QR Code.</p>
      </div>
    </aside>}
    {header && <div className={styles.header}>{header}</div>}
    <div className={styles.sheet} data-auth-sheet>{children}</div>
  </div>;
}
