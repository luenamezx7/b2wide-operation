import Link from 'next/link';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { PageFooter, PageHeader } from './PageChrome';
import { ScrollReveal } from './ScrollReveal';

/**
 * Branded status layout, also used when a protected page cannot load its session.
 * `header={false}` when the page already draws it (e.g. inside `AuthShell`).
 */
export function PageStatus({ label, title, description, alert = false, header = true }: {
  label: string; title: string; description: string; alert?: boolean; header?: boolean;
}) {
  return (
    <div className="interior-page">
      {header && <PageHeader />}
      <main className="page-narrow page-status" id="main-content">
        <ScrollReveal preset="card" className="page-panel page-status-panel">
          <p className="page-kicker">B2WIDE / {label}</p>
          <h1 className="page-title">{title}</h1>
          <p role={alert ? 'alert' : undefined}>{description}</p>
          <div className="page-status-actions">
            <Link href="/" className="btn-primary-nex"><ArrowLeft size={16} aria-hidden="true" /> Voltar ao site</Link>
            <a href="mailto:suporte@b2wide.com.br" className="page-text-link">Falar com a B2WIDE <ArrowUpRight size={16} aria-hidden="true" /></a>
          </div>
        </ScrollReveal>
      </main>
      <PageFooter />
    </div>
  );
}
