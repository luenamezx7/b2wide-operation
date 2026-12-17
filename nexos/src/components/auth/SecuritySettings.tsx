'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { authClient, authErrorMessage } from '@/lib/auth/client';
import { setFirstPassword } from '@/lib/auth/security-actions';
import { evaluatePassword } from '@/lib/auth/password-strength';
import { AuthTransition, type AuthPhase } from './AuthTransition';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AuthError, AuthField, AuthSecondary, AuthSubmit, PasswordField } from './AuthFields';
import formStyles from './AuthForm.module.css';
import styles from './SecuritySettings.module.css';

interface Props { enabled: boolean; hasPassword: boolean; isAdmin: boolean; callbackUrl: string | null }
interface SavedPasskey { id: string; name?: string | null; createdAt?: Date | string | null }

export function SecuritySettings({ enabled: initialEnabled, hasPassword: initialPassword, isAdmin, callbackUrl }: Props) {
  const lock = useRef(false);
  const [passwordPhase, setPasswordPhase] = useState<AuthPhase>('idle');
  const passwordConfirmed = useRef<(() => void) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [enabled, setEnabled] = useState(initialEnabled);
  const [hasPassword, setHasPassword] = useState(initialPassword);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [qr, setQr] = useState('');
  const [manualKey, setManualKey] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [passkeys, setPasskeys] = useState<SavedPasskey[]>([]);
  const [keysLoading, setKeysLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  async function guard(fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(''); setMessage('');
    try { await fn(); }
    catch (err) { setError(authErrorMessage(err, 'Não foi possível concluir. Confira sua conexão e tente novamente.')); }
    finally { lock.current = false; setBusy(false); }
  }
  async function loadKeys() {
    const result = await authClient.passkey.listUserPasskeys();
    if (result.error) throw result.error;
    setPasskeys((result.data ?? []).map(key => ({ id: key.id, name: key.name, createdAt: key.createdAt })));
  }
  useEffect(() => {
    let active = true;
    void authClient.passkey.listUserPasskeys().then(result => {
      if (!active) return;
      if (result.error) setError(authErrorMessage(result.error, 'Não foi possível listar suas chaves de acesso.'));
      else setPasskeys((result.data ?? []).map(key => ({ id: key.id, name: key.name, createdAt: key.createdAt })));
    }).catch(() => { if (active) setError('Não foi possível listar suas chaves de acesso.'); })
      .finally(() => { if (active) setKeysLoading(false); });
    return () => { active = false; };
  }, []);

  const passwordField = (id: string) => hasPassword && <PasswordField id={id} label="Senha atual" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} disabled={busy} required maxLength={256} />;

  return <div className={styles.grid}>
    {error && <div className={styles.notice}><AuthError id="security-feedback">{error}</AuthError></div>}
    {message && <p role="status" className={`${formStyles.message} ${styles.notice}`}>{message}</p>}
    {isAdmin && !enabled && <p className={`${formStyles.message} ${styles.notice}`}>Operadores precisam ativar o autenticador para acessar o painel administrativo.</p>}
    <Card data-auth-block data-auth-card tabIndex={-1} className={styles.passwordCard}>
      <AuthTransition phase={passwordPhase} onComplete={() => passwordConfirmed.current?.()} pendingLabel="Salvando nova senha. Aguarde." successLabel="Senha atualizada.">
      <CardHeader><CardTitle>Senha</CardTitle><CardDescription>{hasPassword ? 'Confirme a senha atual para escolher uma nova. As outras sessões serão encerradas.' : 'Sua conta usa acesso sem senha. Você também pode cadastrar uma senha.'}</CardDescription></CardHeader>
      <CardContent><form onSubmit={e => {
        e.preventDefault(); const element = e.currentTarget; const form = new FormData(element);
        void guard(async () => {
          if (newPassword !== String(form.get('confirm') ?? '')) { setError('As senhas precisam ser iguais.'); return; }
          if (!evaluatePassword(newPassword).acceptable) { setError('Use 12+ caracteres, maiúscula, minúscula, número e símbolo.'); return; }
          setPasswordPhase('loading');
          try {
            if (!hasPassword) {
              const result = await setFirstPassword(newPassword);
              if (!result.ok) throw new Error(result.error ?? 'Não foi possível definir a senha.');
            } else {
              const result = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
              if (result.error) throw result.error;
            }
          } catch (err) { setPasswordPhase('error'); throw err; }
          await new Promise<void>(resolve => { passwordConfirmed.current = resolve; setPasswordPhase('success'); });
          passwordConfirmed.current = null;
          setPasswordPhase('idle');
          setHasPassword(true);
          setCurrentPassword(''); setNewPassword(''); setMessage('Senha atualizada. Guarde-a em um gerenciador de senhas.');
          element.reset();
        });
      }} className={styles.form}>
        {passwordField('password-current')}
        <div className={styles.meterField}>
          <PasswordField id="password-new" label="Nova senha" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={12} maxLength={256} disabled={busy} />
          <PasswordStrengthMeter password={newPassword} />
        </div>
        <PasswordField id="password-confirm" name="confirm" label="Confirmar nova senha" autoComplete="new-password" required minLength={12} maxLength={256} disabled={busy} />
        <AuthSubmit arrow={false} disabled={busy}>{hasPassword ? 'Trocar senha' : 'Definir senha'}</AuthSubmit>
      </form></CardContent>
      </AuthTransition>
    </Card>
    <Card data-auth-block className={styles.authenticatorCard}>
      <CardHeader><CardTitle>Aplicativo autenticador (2FA)</CardTitle><CardDescription>{enabled ? 'Ativo. Novos acessos exigem o segundo fator, inclusive por Google, GitHub, Magic Link e Passkey.' : 'Use Google Authenticator, 1Password ou outro aplicativo TOTP.'}</CardDescription></CardHeader>
      <CardContent className="flex flex-col gap-5">
        {!enabled && !qr && <form onSubmit={e => { e.preventDefault(); void guard(async () => {
          const result = await authClient.twoFactor.enable({ method: 'totp', issuer: 'B2WIDE', ...(hasPassword ? { password: currentPassword } : {}) });
          if (result.error) throw result.error;
          const data = result.data as { totpURI?: string; backupCodes?: string[] };
          if (!data.totpURI) throw new Error('Não foi possível gerar o autenticador.');
          const QRCode = await import('qrcode');
          setQr(await QRCode.toDataURL(data.totpURI, { width: 240, margin: 2 }));
          setManualKey(new URL(data.totpURI).searchParams.get('secret') ?? '');
          setBackupCodes(data.backupCodes ?? []); setCurrentPassword('');
        }); }} className={styles.form}>{passwordField('mfa-current')}<AuthSubmit arrow={false} disabled={busy}>Ativar autenticador</AuthSubmit></form>}
        {qr && <>
          <p>Escaneie o QR Code no aplicativo. Confirme um código para ativar a proteção.</p>
          <Image src={qr} alt="QR Code para cadastrar o aplicativo autenticador" width={240} height={240} unoptimized />
          <details><summary>Não consigo escanear: chave manual</summary><code className="break-all">{manualKey}</code></details>
          <form onSubmit={e => { e.preventDefault(); const code = String(new FormData(e.currentTarget).get('code') ?? ''); void guard(async () => {
            const result = await authClient.twoFactor.verifyTotp({ code, trustDevice: false });
            if (result.error) throw result.error;
            setEnabled(true); setQr(''); setManualKey(''); setMessage('Autenticador ativado. Guarde os códigos de recuperação abaixo.');
          }); }} className={styles.form}><AuthField id="mfa-code" name="code" label="Código do aplicativo" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required disabled={busy} /><AuthSubmit arrow={false} disabled={busy}>Confirmar autenticador</AuthSubmit></form>
        </>}
        {enabled && !isAdmin && <form onSubmit={e => { e.preventDefault(); void guard(async () => {
          const result = await authClient.twoFactor.disable(hasPassword ? { password: currentPassword } : {});
          if (result.error) throw result.error;
          setEnabled(false); setBackupCodes([]); setCurrentPassword(''); setMessage('Autenticador desativado.');
        }); }} className={styles.form}>{passwordField('mfa-disable-password')}<AuthSecondary type="submit" disabled={busy}>Desativar autenticador</AuthSecondary></form>}
        {enabled && <form onSubmit={e => { e.preventDefault(); void guard(async () => {
          const result = await authClient.twoFactor.generateBackupCodes(hasPassword ? { password: currentPassword } : {});
          if (result.error) throw result.error;
          setBackupCodes(result.data?.backupCodes ?? []); setCurrentPassword(''); setMessage('Novos códigos gerados. Os anteriores deixaram de funcionar.');
        }); }} className={styles.form}>{passwordField('backup-password')}<AuthSecondary type="submit" disabled={busy}>Gerar novos códigos de recuperação</AuthSecondary></form>}
        {enabled && backupCodes.length > 0 && <section aria-label="Códigos de recuperação" className="flex flex-col gap-3">
          <p>Salve estes códigos em local seguro. Cada código pode ser usado uma única vez.</p>
          <ul className="grid grid-cols-2 gap-2 font-mono text-sm">{backupCodes.map(code => <li key={code}>{code}</li>)}</ul>
          <AuthSecondary disabled={busy} onClick={() => void guard(async () => { await navigator.clipboard.writeText(backupCodes.join('\n')); setMessage('Códigos copiados. Guarde-os em local seguro.'); })}>Copiar códigos</AuthSecondary>
        </section>}
        {enabled && callbackUrl && <Link href={callbackUrl} className={styles.link}>Continuar para o destino solicitado</Link>}
      </CardContent>
    </Card>
    <Card data-auth-block className={styles.keysCard}>
      <CardHeader><CardTitle>Chaves de acesso</CardTitle><CardDescription>Entre com Touch ID, Face ID, Windows Hello ou uma chave de segurança. A B2WIDE não recebe seus dados biométricos.</CardDescription></CardHeader>
      <CardContent className="flex flex-col gap-5">
        <form className={styles.keysForm} onSubmit={e => { e.preventDefault(); const name = String(new FormData(e.currentTarget).get('name') ?? '').trim(); void guard(async () => {
          if (!window.isSecureContext || !window.PublicKeyCredential) throw new Error('Este navegador não suporta chaves de acesso neste endereço. Use HTTPS.');
          const result = await authClient.passkey.addPasskey({ name });
          if (result.error) throw result.error;
          await loadKeys(); setMessage('Chave de acesso cadastrada.');
        }); }}><AuthField id="passkey-name" name="name" label="Nome da chave de acesso" placeholder="Meu computador" maxLength={80} required disabled={busy} /><AuthSubmit arrow={false} disabled={busy}>Cadastrar chave de acesso</AuthSubmit></form>
        {keysLoading ? <p role="status">Carregando suas chaves…</p> : passkeys.length === 0 ? <p>Nenhuma chave de acesso cadastrada.</p> : <ul className={styles.keyList}>{passkeys.map(key => <li key={key.id}>
          <span>{key.name || 'Chave de acesso'}</span>
          {pendingDelete === key.id ? <div className={styles.keyActions}><AuthSecondary className={styles.inlineButton} disabled={busy} onClick={() => void guard(async () => {
            const result = await authClient.passkey.deletePasskey({ id: key.id });
            if (result.error) throw result.error;
            setPendingDelete(null); await loadKeys(); setMessage('Chave de acesso removida.');
          })}>Confirmar remoção</AuthSecondary><AuthSecondary className={styles.inlineButton} onClick={() => setPendingDelete(null)}>Cancelar</AuthSecondary></div>
            : <AuthSecondary className={styles.inlineButton} disabled={busy} onClick={() => setPendingDelete(key.id)}>Remover</AuthSecondary>}
        </li>)}</ul>}
      </CardContent>
    </Card>
  </div>;
}
