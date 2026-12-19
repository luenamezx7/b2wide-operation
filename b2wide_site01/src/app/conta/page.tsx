import { redirect } from 'next/navigation';
import { getUserAccess } from '@/lib/auth/session';
import AccountClient from '@/components/account/AccountClient';
import { PageStatus } from '@/components/PageStatus';
import { AuthShell } from '@/components/auth/AuthShell';
import { PageHeader } from '@/components/PageChrome';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Minha conta | B2WIDE', robots: { index: false, follow: false } };

export default async function ContaPage() {
  const access = await getUserAccess();
  if (!access.ok) {
    if (access.status === 503) return <AuthShell mode="scroll" header={<PageHeader accountOnly />}><PageStatus label="Minha conta" title="Serviço temporariamente indisponível" description="Não foi possível verificar sua sessão. Tente novamente em alguns instantes." alert header={false} /></AuthShell>;
    redirect('/portal/acesso?callbackUrl=/conta');
  }
  return <AccountClient />;
}
