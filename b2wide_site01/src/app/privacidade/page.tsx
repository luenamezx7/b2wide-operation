import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata('/privacidade', 'Política de Privacidade', 'Como a B2WIDE coleta, usa e protege dados pessoais no site, na sua conta e no atendimento comercial.');

export default function PrivacidadePage() {
  return <LegalPage slug="privacidade" />;
}
