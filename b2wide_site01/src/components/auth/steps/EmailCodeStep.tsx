'use client';

import type { ReactNode, Ref } from 'react';
import { AuthField, AuthSubmit, AuthTextButton } from '../AuthFields';
import styles from '../AuthForm.module.css';

/** Pedir o código por e-mail; depois do envio, `challenge` (o EmailCodeChallenge) assume. */
export function EmailCodeStep({ busy, blocked, error, emailRef, captcha, challenge, onSubmit, onBack }: {
  busy: boolean; blocked: boolean; error: ReactNode; emailRef: Ref<HTMLInputElement>; captcha: ReactNode; challenge: ReactNode;
  onSubmit: (email: string) => void; onBack: () => void;
}) {
  if (challenge) return challenge;
  return <form className={styles.form} onSubmit={event => { event.preventDefault(); onSubmit(String(new FormData(event.currentTarget).get('email') ?? '').trim()); }}>
    <AuthField ref={emailRef} id="login-email" name="email" label="E-mail" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}
      required maxLength={254} placeholder="voce@empresa.com" readOnly={busy} />
    {captcha}
    <AuthSubmit disabled={busy || blocked} loading={busy} aria-busy={busy}>Enviar código de verificação</AuthSubmit>
    {error}
    <AuthTextButton disabled={busy} onClick={onBack}>Voltar ao login</AuthTextButton>
  </form>;
}
