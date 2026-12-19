import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm';
import { CustomerAuthPanel } from '@/components/auth/CustomerAuthPanel';
import styles from '@/components/auth/AuthForm.module.css';

/** The recovery token proves mailbox ownership; this flow requires no session or MFA. */
export const metadata: Metadata = { title: 'Redefinir senha | B2WIDE', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const params = await searchParams;
  const raw = params.token;
  const token = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? '';
  if (token) return <ResetPasswordForm token={token} />;
  return <CustomerAuthPanel title="Link necessário" titleId="reset-link-title" description="Para redefinir a senha, use o link enviado por e-mail. Ele é de uso único e expira em 1 hora. Se ele expirou, peça um novo.">
    <Link href="/portal/acesso?mode=forgot" className={`${styles.submit} ${styles.linkButton}`}>Pedir um novo link</Link>
  </CustomerAuthPanel>;
}
