import type { ReactNode } from 'react';
import Link from 'next/link';
import { BrandLogo } from '../BrandLogo';
import { AuthTransition, type AuthPhase } from './AuthTransition';
import styles from './AuthForm.module.css';

/** Conteúdo padrão da folha de acesso: logo, título, descrição, etapa e pé. */
export function AuthSheetPanel({ titleId, title, description, phase = 'idle', onConfirmed, pendingLabel, successLabel, footer, children }: {
  titleId: string; title: string; description: ReactNode; phase?: AuthPhase; onConfirmed?: () => void;
  pendingLabel?: string; successLabel?: string; footer: ReactNode; children: ReactNode;
}) {
  return <main className={styles.panelWrap} id="main-content">
    <section className={styles.panelWrap} aria-labelledby={titleId} data-reveal-state="visible">
      <div className={styles.panel} data-auth-card tabIndex={-1}>
        <AuthTransition phase={phase} onComplete={onConfirmed} pendingLabel={pendingLabel} successLabel={successLabel}>
          <header className={styles.header}>
            <Link href="/" aria-label="B2WIDE — página inicial" className={styles.brand}><BrandLogo surface="auto" /></Link>
            <h1 id={titleId} className={styles.heading}>{title}</h1>
            <p className={styles.description}>{description}</p>
          </header>
          <div className={styles.body}>{children}</div>
          <footer className={styles.footer}>{footer}</footer>
        </AuthTransition>
      </div>
    </section>
  </main>;
}
