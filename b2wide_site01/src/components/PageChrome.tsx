'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { BrandLogo } from './BrandLogo';
import { NavigationGlass } from './NavigationGlass';
import { ProfileOrb } from './ProfileOrb';
import { LanguageSwitch } from './LanguageSwitch';
import { publicTranslationPaths, useLocale } from '@/lib/locale';

const PAGE_LINKS = [
  { href: '/#showcase', label: 'Placa NFC' },
  { href: '/#services', label: 'Serviços' },
  { href: '/portal/acesso', label: 'Minha conta' },
];

/** Shared navigation for reading, service and account pages. */
export function PageHeader({ children, accountOnly = false }: { children?: ReactNode; accountOnly?: boolean }) {
  const pathname = usePathname();
  const { t } = useLocale();
  return (
    <header className="page-header" role="banner" data-page-header>
      <NavigationGlass />
      <a href="#main-content" className="page-skip-link">{t('Pular para o conteúdo')}</a>
       <Link href="/" className="page-header-brand" aria-label={`B2WIDE — ${t('página inicial')}`}><BrandLogo surface="page" /></Link>
       {!accountOnly && <nav className="page-header-nav" aria-label={t('Navegação de páginas')}>
         {PAGE_LINKS.map(({ href, label }) => <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined}>{href === '/portal/acesso' && <ProfileOrb />}{t(label)}</Link>)}
       </nav>}
      <div className="page-header-actions">
        {children}
        {publicTranslationPaths.has(pathname) && <LanguageSwitch />}
        <Link href="/" className="page-back-link"><ArrowLeft size={16} aria-hidden="true" /><span>{t('Voltar ao site')}</span></Link>
      </div>
    </header>
  );
}

export function PageFooter() {
  const { t } = useLocale();
  return (
    <footer className="page-footer">
      <p>© {new Date().getFullYear()} B2WIDE.</p>
       <nav aria-label={t('Links institucionais')}>
        <Link href="/privacidade">{t('Privacidade')}</Link>
        <Link href="/termos">{t('Termos')}</Link>
        <Link href="/cookies">Cookies</Link>
        <a href="mailto:suporte@b2wide.com.br">{t('Fale com a B2WIDE')} <ArrowUpRight size={13} aria-hidden="true" /></a>
      </nav>
    </footer>
  );
}
