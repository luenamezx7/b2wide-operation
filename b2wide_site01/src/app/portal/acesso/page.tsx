import { redirect } from 'next/navigation';
import { getUserAccess } from '@/lib/auth/session';
import { sanitizeCallbackPath } from '@/lib/auth/callback';
/**
 * Página de acesso do cliente.
 * Redireciona para /conta em caso de autenticação bem-sucedida.
 */
import { LoginForm } from '@/components/auth/LoginForm';

export const metadata = { title: 'Área do cliente | B2WIDE', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PortalAcessoPage({
  searchParams,
}: {
  searchParams: Promise<{ confirmation?: string | string[]; callbackUrl?: string | string[]; mfa?: string | string[]; verified?: string | string[]; mode?: string | string[] }>;
}) {
  const access = await getUserAccess();
  const params = await searchParams;
  if (access.ok) redirect(sanitizeCallbackPath(params.callbackUrl) ?? '/conta');
  return (
    <LoginForm
      confirmationError={params.confirmation === 'error'}
      callbackUrl={sanitizeCallbackPath(params.callbackUrl)}
      initialStep={params.mfa === 'required' ? 'totp' : 'credentials'}
      initialMode={params.mode === 'forgot' ? 'forgot' : 'login'}
      verified={params.verified === '1'}
    />
  );
}
