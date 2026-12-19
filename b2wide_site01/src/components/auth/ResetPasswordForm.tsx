'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';
import { evaluatePassword } from '@/lib/auth/password-strength';
import { authClient, authErrorMessage } from '@/lib/auth/client';
import { type AuthPhase } from './AuthTransition';
import { CustomerAuthPanel } from './CustomerAuthPanel';
import { AuthError, AuthSubmit, PasswordField } from './AuthFields';
import styles from './AuthForm.module.css';

export function ResetPasswordForm({ token }: { token: string }) {
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');
  const [phase, setPhase] = useState<AuthPhase>('idle');
  const [expired, setExpired] = useState(false);

  async function handleSubmit(form: FormData) {
    if (busyRef.current) return;
    const pass = String(form.get('password') ?? '');
    const confirm = String(form.get('confirmPassword') ?? '');
    setError(''); setExpired(false);
    if (pass !== confirm) {
      setError('As senhas precisam ser iguais.');
      return;
    }
    if (!evaluatePassword(pass).acceptable) {
      setError('A senha precisa de: 12+ caracteres, maiúscula, minúscula, número e símbolo.');
      return;
    }
    busyRef.current = true;
    setBusy(true); setPhase('loading');
    let confirmed = false;
    try {
      const { error: err } = await authClient.resetPassword({ newPassword: pass, token });
      if (err) {
        const detail = String((err as { message?: unknown }).message ?? '');
        const linkExpired = /expired|invalid|token/i.test(detail);
        setExpired(linkExpired);
        setError(linkExpired ? 'Este link expirou ou já foi usado. Peça um novo para continuar.' : authErrorMessage(err, 'Não foi possível salvar a nova senha. Tente novamente.'));
        return;
      }
      // Remove o token da barra de endereço: voltar não deve reenviar o formulário.
      window.history.replaceState(null, '', '/portal/redefinir');
      confirmed = true;
      setPhase('success');
    } catch (err) {
      setError(authErrorMessage(err, 'Conexão indisponível. Tente novamente.'));
    } finally {
      if (!confirmed) { busyRef.current = false; setBusy(false); setPhase('error'); }
    }
  }

  return <CustomerAuthPanel title="Defina nova senha" titleId="reset-title" description="Escolha uma senha forte. O link de recuperação confirma que é você." phase={phase} onConfirmed={() => window.location.replace('/portal/acesso')}>
    <form className={styles.form} onSubmit={event => { event.preventDefault(); void handleSubmit(new FormData(event.currentTarget)); }}>
      <PasswordField id="reset-password" name="password" label="Nova senha" autoComplete="new-password" required minLength={12} maxLength={256}
        value={password} onChange={event => setPassword(event.target.value)} readOnly={busy} invalid={!!error && !expired}
        aria-describedby="reset-password-strength" hint="Mínimo de 12 caracteres, com maiúscula, minúscula, número e símbolo." />
      <PasswordStrengthMeter password={password} id="reset-password-strength" />
      <PasswordField id="reset-confirm" name="confirmPassword" label="Confirmar nova senha" autoComplete="new-password" required minLength={12} maxLength={256} readOnly={busy} />
      <AuthSubmit disabled={busy || expired}>Salvar nova senha</AuthSubmit>
      {error && <AuthError id="reset-feedback">{error}</AuthError>}
      {expired && <Link href="/portal/acesso?mode=forgot" className={`${styles.secondary} ${styles.linkButton}`}>Pedir novo link<ArrowRight size={18} aria-hidden="true" /></Link>}
    </form>
  </CustomerAuthPanel>;
}
