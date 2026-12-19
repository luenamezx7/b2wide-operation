'use client';

import type { ReactNode, Ref } from 'react';
import { Fingerprint } from 'lucide-react';
import { AuthField, AuthSecondary, AuthSubmit, AuthTextButton, PasswordField } from '../AuthFields';
import { cn } from '@/lib/utils';
import styles from '../AuthForm.module.css';

/** E-mail e senha, com as outras formas de entrar logo abaixo. */
export function PasswordStep({ busy, blocked, loading, rejected, error, message, emailRef, passwordRef, captcha, onSubmit, onEdit, onForgot, onEmailCode, onPasskey }: {
  busy: boolean; blocked: boolean; loading: boolean; rejected: boolean; error: ReactNode; message: ReactNode;
  emailRef: Ref<HTMLInputElement>; passwordRef: Ref<HTMLInputElement>; captcha: ReactNode;
  onSubmit: (email: string, password: string) => void; onEdit: () => void; onForgot: () => void; onEmailCode: () => void; onPasskey: () => void;
}) {
  const describedBy = rejected ? 'login-feedback' : undefined;
  return <>
    <form className={cn(styles.form, rejected && styles.rejected)} data-credential-rejected={rejected}
      onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); onSubmit(String(form.get('email') ?? '').trim(), String(form.get('password') ?? '')); }}>
      <AuthField ref={emailRef} id="login-email" name="email" label="E-mail" type="email" inputMode="email" autoComplete="username webauthn" autoCapitalize="none" autoCorrect="off" spellCheck={false}
        required maxLength={254} placeholder="voce@empresa.com" readOnly={busy} invalid={rejected} aria-describedby={describedBy} onChange={onEdit} />
      <PasswordField ref={passwordRef} id="login-password" name="password" label="Senha" autoComplete="current-password" required minLength={1} maxLength={256}
        readOnly={busy} invalid={rejected} aria-describedby={describedBy} onChange={onEdit} capsLockId="login-caps-lock"
        trailing={<AuthTextButton onClick={onForgot} disabled={busy}>Esqueceu a senha?</AuthTextButton>} />
      {captcha}
      <AuthSubmit disabled={busy || blocked} loading={loading} aria-busy={busy}>Entrar</AuthSubmit>
      {error}
    </form>
    {message || <p className={styles.divider} aria-hidden="true">ou</p>}
    <div className={styles.alternate}>
      <AuthSecondary disabled={busy} onClick={onPasskey} aria-label="Entrar com chave de acesso"><Fingerprint size={16} aria-hidden="true" />Chave de acesso</AuthSecondary>
      <AuthSecondary disabled={busy} onClick={onEmailCode} aria-label="Entrar com código por e-mail">Código por e-mail</AuthSecondary>
    </div>
  </>;
}
