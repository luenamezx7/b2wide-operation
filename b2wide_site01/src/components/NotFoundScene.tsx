'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { PageFooter, PageHeader } from './PageChrome';
import { useLocale } from '@/lib/locale';
import styles from './StatusScene.module.css';

const SHORTCUTS = [
  { href: '/#showcase', label: 'Placa NFC' },
  { href: '/#services', label: 'Serviços' },
  { href: '/#faq', label: 'Dúvidas' },
] as const;

/** 404: the mascot sleeps inside the zero; touch or hover wakes it up. */
export function NotFoundScene() {
  const { t } = useLocale();
  const pathname = usePathname();
  const attempted = pathname && pathname !== '/' ? pathname : null;

  return (
    <div className="interior-page">
      <PageHeader />
      <main className={`page-narrow ${styles.scene}`} id="main-content">
        <div className={styles.numbers} aria-hidden="true">
          <span className={styles.digit}>4</span>
          <span className={styles.digit}>0</span>
          <span className={styles.digit}>4</span>
        </div>
        <p className={styles.kicker}>B2WIDE / 404</p>
        <h1 className={styles.title}>{t('Esta página saiu do fluxo.')}</h1>
        <p className={styles.lead}>{t('O endereço não existe ou mudou de lugar. Volte ao site e continue de onde parou.')}</p>
        {attempted && <p className={styles.path}><span>{t('Você tentou abrir')}</span> <code>{attempted}</code></p>}
        <div className={styles.actions}>
          <Link href="/" className="btn-primary-nex"><ArrowLeft size={16} aria-hidden="true" /> {t('Voltar ao site')}</Link>
          <a href="mailto:suporte@b2wide.com.br" className="page-text-link">{t('Falar com a B2WIDE')} <ArrowUpRight size={16} aria-hidden="true" /></a>
        </div>
        <nav className={styles.shortcuts} aria-label={t('Atalhos')}>
          <span>{t('Ou vá direto para')}</span>
          {SHORTCUTS.map(({ href, label }) => <Link key={href} href={href}>{t(label)}</Link>)}
        </nav>
      </main>
      <PageFooter />
    </div>
  );
}
