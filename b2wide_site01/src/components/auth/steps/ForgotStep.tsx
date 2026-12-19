'use client';

import type { ReactNode, Ref } from 'react';
import { MailCheck } from 'lucide-react';
import { AuthField, AuthSecondary, AuthSubmit, AuthTextButton } from '../AuthFields';
import styles from '../AuthForm.module.css';

/** Pedir o link de redefinição e, depois, o estado "verifique seu e-mail". */
export function ForgotStep({ busy, blocked, error, message, sentTo, resendIn, emailRef, captcha, onSubmit, onResend, onOtherEmail, onBack }: {
  busy: boolean; blocked: boolean; error: ReactNode; message: ReactNode; sentTo: string | null; resendIn: number;
  emailRef: Ref<HTMLInputElement>; captcha: ReactNode;
  onSubmit: (email: string) => void; onResend: () => void; onOtherEmail: () => void; onBack: () => void;
}) {
  if (sentTo) return <div className={styles.sent} data-reset-sent>
    <span className={styles.sentIcon} aria-hidden="true"><MailCheck size={24} strokeWidth={1.5} /></span>
    <p className={styles.recipient} role="status" aria-live="polite">Se houver uma conta ativa para <strong>{sentTo}</strong>, enviamos um link para redefinir a senha. Confira também o spam.</p>
    {message}
    {captcha}
    <div className={styles.actions} data-full>
      <AuthTextButton disabled={busy || resendIn > 0 || blocked} onClick={onResend}>{busy ? 'Enviando…' : resendIn > 0 ? `Reenviar em ${resendIn}s` : 'Reenviar link'}</AuthTextButton>
      <AuthTextButton disabled={busy} onClick={onOtherEmail}>Usar outro e-mail</AuthTextButton>
    </div>
    <AuthSecondary disabled={busy} onClick={onBack}>Voltar ao login</AuthSecondary>
  </div>;
  return <form className={styles.form} onSubmit={event => { event.preventDefault(); onSubmit(String(new FormData(event.currentTarget).get('email') ?? '').trim()); }}>
    <AuthField ref={emailRef} id="login-email" name="email" label="E-mail" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}
      required maxLength={254} placeholder="voce@empresa.com" readOnly={busy} />
    {captcha}
    <AuthSubmit disabled={busy || blocked} loading={busy} aria-busy={busy}>Enviar link de redefinição</AuthSubmit>
    {error}
    <AuthTextButton disabled={busy} onClick={onBack}>Voltar ao login</AuthTextButton>
  </form>;
}
