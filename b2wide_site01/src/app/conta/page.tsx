import { redirect } from 'next/navigation';
import { getUserAccess } from '@/lib/auth/session';
import { PageStatus } from '@/components/PageStatus';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Minha conta | B2WIDE', robots: { index: false, follow: false } };

// shortcut: placeholder while the logged-in panel is rebuilt from scratch; replace with the new panel.
export default async function ContaPage() {
  const access = await getUserAccess();
  if (!access.ok) {
    if (access.status === 503) return <PageStatus label="Minha conta" title="Serviço temporariamente indisponível" description="Não foi possível verificar sua sessão. Tente novamente em alguns instantes." alert />;
    redirect('/portal/acesso?callbackUrl=/conta');
  }
  return <PageStatus label="Minha conta" title="Painel em reconstrução" description="Estamos refazendo a área do cliente. Enquanto isso, fale com a gente pelo WhatsApp." />;
}
