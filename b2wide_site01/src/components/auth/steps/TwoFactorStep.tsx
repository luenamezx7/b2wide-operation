'use client';

import { useState, type ReactNode, type Ref } from 'react';
import { OtpInput, type OtpInputHandle } from '@/components/ui/otp-input';
import { AuthField, AuthSubmit, AuthTextButton } from '../AuthFields';
import styles from '../AuthForm.module.css';

/** Segundo fator: código do aplicativo autenticador ou código de recuperação. */
export function TwoFactorStep({ busy, loading, error, invalid, backup, totpRef, codeRef, onVerify, onToggleBackup, onSignOut, onEdit }: {
  busy: boolean; loading: boolean; error: ReactNode; invalid: boolean; backup: boolean;
  totpRef: Ref<OtpInputHandle>; codeRef: Ref<HTMLInputElement>;
  onVerify: (code: string) => void; onToggleBackup: () => void; onSignOut: () => void; onEdit: () => void;
}) {
  const [totp, setTotp] = useState('');
  return <form className={styles.form} onSubmit={event => { event.preventDefault(); onVerify(backup ? String(new FormData(event.currentTarget).get('code') ?? '').trim() : totp); }}>
    {backup
      ? <AuthField ref={codeRef} key="backup" id="login-code" name="code" label="Código de recuperação" autoComplete="one-time-code" required minLength={1} maxLength={64}
        readOnly={busy} invalid={invalid} aria-describedby={invalid ? 'login-feedback' : undefined} className="font-mono" />
      : <div className={styles.code}><OtpInput key="totp" ref={totpRef} length={6} label="Código do autenticador" autoFocus disabled={busy} status={invalid ? 'error' : 'idle'}
        hint="Esta verificação expira em 10 minutos." onChange={value => { setTotp(value); if (value) onEdit(); }} onComplete={value => onVerify(value)} /></div>}
    <AuthSubmit disabled={busy || (!backup && totp.length !== 6)} loading={loading}>Confirmar acesso</AuthSubmit>
    {error}
    <div className={styles.actions}>
      <AuthTextButton disabled={busy} onClick={() => { setTotp(''); onToggleBackup(); }}>{backup ? 'Usar aplicativo autenticador' : 'Usar código de recuperação'}</AuthTextButton>
      <AuthTextButton disabled={busy} onClick={onSignOut}>Sair e usar outra conta</AuthTextButton>
    </div>
  </form>;
}
