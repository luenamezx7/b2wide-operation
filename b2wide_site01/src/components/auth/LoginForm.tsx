'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Turnstile } from '@/components/Turnstile';
import { sanitizeCallbackPath } from '@/lib/auth/callback';
import { useTurnstileConfig } from '@/lib/use-turnstile-config';
import { authClient, authErrorMessage, signOutAccount } from '@/lib/auth/client';
import type { OtpInputHandle } from '@/components/ui/otp-input';
import { AuthShell } from './AuthShell';
import { AuthSheetPanel } from './AuthSheetPanel';
import { AuthError } from './AuthFields';
import { type AuthPhase } from './AuthTransition';
import { EmailCodeChallenge } from './EmailCodeChallenge';
import { PasswordStep } from './steps/PasswordStep';
import { ForgotStep } from './steps/ForgotStep';
import { EmailCodeStep } from './steps/EmailCodeStep';
import { TwoFactorStep } from './steps/TwoFactorStep';
import styles from './AuthForm.module.css';

type Mode = 'login' | 'forgot' | 'email-code';
const MODE_DESCRIPTION: Record<Mode, string> = {
  login: 'Entre com seu e-mail e senha ou escolha outra forma de acesso.',
  forgot: 'Receba um link para definir uma nova senha.',
  'email-code': 'Receba um código de 6 dígitos no seu e-mail para entrar sem senha.',
};
const RESEND_SECONDS = 60;
const LEGAL = [['/privacidade', 'Privacidade'], ['/termos', 'Termos'], ['/lgpd', 'LGPD'], ['/cookies', 'Cookies']] as const;

interface LoginFormProps {
  confirmationError?: boolean;
  callbackUrl?: string | null;
  initialStep?: 'credentials' | 'totp';
  initialMode?: 'login' | 'forgot';
  verified?: boolean;
}
function needsTwoFactor(data: unknown): boolean {
  return !!data && typeof data === 'object' && (data as { twoFactorRedirect?: unknown }).twoFactorRedirect === true;
}

/** Coordena as etapas do acesso do cliente; cada etapa só desenha o formulário dela. */
export function LoginForm({ confirmationError, callbackUrl, initialStep = 'credentials', initialMode = 'login', verified }: LoginFormProps) {
  const busyRef = useRef(false);
  const phaseRef = useRef<AuthPhase>('idle');
  const navigating = useRef(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const totpRef = useRef<OtpInputHandle>(null);
  const previousInteraction = useRef({ mode: initialMode as Mode, step: initialStep, backup: false });
  const destination = sanitizeCallbackPath(callbackUrl) ?? '/conta';
  const [authPhase, setAuthPhase] = useState<AuthPhase>('idle');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(confirmationError ? 'Não foi possível concluir o acesso. O link expirou, já foi usado ou a autorização foi cancelada. Tente novamente.' : '');
  const [message, setMessage] = useState(verified ? 'E-mail confirmado. Entre para continuar.' : '');
  const [codeEmail, setCodeEmail] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [step, setStep] = useState(initialStep);
  const [backup, setBackup] = useState(false);
  const [passwordRejected, setPasswordRejected] = useState(false);
  const [captcha, setCaptcha] = useState('');
  const [captchaKey, setCaptchaKey] = useState(0);
  const security = useTurnstileConfig();
  const captchaBlocked = security.loading || !!security.error || (security.required && !captcha);
  const fetchOptions = { headers: captcha ? { 'x-captcha-response': captcha } : {} };
  const feedbackError = error || (step === 'credentials' ? security.error : '');
  const animationActive = authPhase === 'loading' || authPhase === 'success';

  function phase(next: AuthPhase) { phaseRef.current = next; setAuthPhase(next); }

  useEffect(() => {
    // A primeira visita mantém o teclado do celular fechado; só trocas explícitas movem o foco.
    const previous = previousInteraction.current;
    if (previous.mode === mode && previous.step === step && previous.backup === backup) return;
    previousInteraction.current = { mode, step, backup };
    if (step === 'totp') { if (backup) codeRef.current?.focus({ preventScroll: true }); else totpRef.current?.focus(); return; }
    emailRef.current?.focus({ preventScroll: true });
  }, [mode, step, backup]);

  useEffect(() => {
    if (resendIn === 0) return;
    const timer = setTimeout(() => setResendIn(value => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  function clearCredentialError() {
    if (!passwordRejected) return;
    setPasswordRejected(false); setError('');
  }
  function finishLogin() {
    navigating.current = true;
    if (phaseRef.current === 'loading') { phase('success'); return; }
    window.location.replace(destination);
  }
  async function guard(fn: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true); setError(''); setMessage(''); setPasswordRejected(false);
    try { await fn(); }
    catch (err) {
      navigating.current = false;
      if (phaseRef.current === 'loading') phase('error');
      setError(err instanceof TypeError ? 'Conexão indisponível. Verifique sua conexão e tente novamente.' : authErrorMessage(err, 'Conexão indisponível. Tente novamente.'));
    }
    finally {
      // Novas tentativas ficam bloqueadas enquanto o destino autenticado carrega.
      if (!navigating.current) {
        setCaptcha(''); setCaptchaKey(value => value + 1);
        if (phaseRef.current === 'loading') phase('error');
        busyRef.current = false; setBusy(false);
      }
    }
  }
  function goMode(next: Mode) {
    phase('idle');
    setMode(next); setCodeEmail(null); setResetSentTo(null); setResendIn(0); setStep('credentials'); setError(''); setMessage(''); setPasswordRejected(false); setCaptcha(''); setCaptchaKey(value => value + 1);
    if (passwordRef.current) passwordRef.current.value = '';
  }
  const requireCaptcha = () => { if (captchaBlocked) throw new Error('Complete a verificação de segurança antes de continuar.'); };

  async function signIn(email: string, password: string) {
    await guard(async () => {
      requireCaptcha();
      phase('loading');
      const result = await authClient.signIn.email({ email, password, fetchOptions });
      if (result.error) {
        const rejected = ['INVALID_EMAIL_OR_PASSWORD', 'INVALID_PASSWORD'].includes((result.error.code ?? '').toUpperCase()) && (!result.error.status || result.error.status === 401);
        setPasswordRejected(rejected);
        setError(rejected ? 'E-mail ou senha incorretos. Confira os dados e tente novamente.'
          : result.error.status === 0 || /fetch|network/i.test(result.error.code ?? '') ? 'Conexão indisponível. Verifique sua conexão e tente novamente.'
          : result.error.status >= 500 ? 'Serviço temporariamente indisponível. Tente novamente em alguns instantes.'
          : authErrorMessage(result.error, 'Não foi possível entrar. Tente novamente em alguns instantes.'));
        return;
      }
      if (passwordRef.current) passwordRef.current.value = '';
      if (needsTwoFactor(result.data)) { phase('idle'); setStep('totp'); return; }
      finishLogin();
    });
  }
  async function requestReset(email: string, resend = false) {
    await guard(async () => {
      requireCaptcha();
      const result = await authClient.requestPasswordReset({ email, redirectTo: `${window.location.origin}/portal/redefinir`, fetchOptions });
      if (result.error) { setError(authErrorMessage(result.error, resend ? 'Não foi possível reenviar o link.' : 'Não foi possível enviar o link.')); return; }
      setResetSentTo(email); setResendIn(RESEND_SECONDS);
      if (resend) setMessage('Link reenviado. Confira a caixa de entrada e o spam.');
    });
  }
  async function sendCode(email: string) {
    let sent = false;
    await guard(async () => {
      requireCaptcha();
      const result = await authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in', fetchOptions });
      if (result.error) { setError(authErrorMessage(result.error, 'Não foi possível enviar o código. Tente novamente.')); return; }
      sent = true;
    });
    return sent;
  }
  async function passkeyLogin() {
    await guard(async () => {
      if (!window.isSecureContext || !window.PublicKeyCredential) { setError('Chaves de acesso exigem um navegador compatível e HTTPS.'); return; }
      const result = await authClient.signIn.passkey();
      if (result.error) { setError(authErrorMessage(result.error, 'O acesso foi cancelado ou a chave não está disponível.')); return; }
      if (needsTwoFactor(result.data)) { phase('idle'); setStep('totp'); return; }
      finishLogin();
    });
  }
  async function verify(code: string) {
    await guard(async () => {
      phase('loading');
      const result = backup ? await authClient.twoFactor.verifyBackupCode({ code, trustDevice: false })
        : await authClient.twoFactor.verifyTotp({ code, trustDevice: false });
      if (result.error) { setError(authErrorMessage(result.error, 'Código inválido, expirado ou já usado.')); if (!backup) totpRef.current?.clear(); return; }
      finishLogin();
    });
  }

  const captchaWidget = <Turnstile key={captchaKey} onVerify={setCaptcha} onExpire={() => setCaptcha('')} onError={() => setCaptcha('')} />;
  const errorNode = feedbackError ? <AuthError id="login-feedback">{feedbackError}</AuthError> : null;
  const messageNode = message ? <p id="login-feedback" role="status" aria-live="polite" className={styles.message}>{message}</p> : null;
  const loading = busy && !animationActive;

  const title = step === 'totp' ? 'Verificação em duas etapas'
    : mode === 'forgot' ? resetSentTo ? 'Verifique seu e-mail' : 'Recuperar senha'
    : mode === 'email-code' ? codeEmail ? 'Confirme seu acesso' : 'Entrar com código por e-mail'
    : 'Entrar na sua conta';
  const description = step === 'totp' ? backup ? 'Digite um dos seus códigos de recuperação para concluir o acesso.' : 'Digite o código de 6 dígitos do seu aplicativo autenticador.'
    : mode === 'forgot' && resetSentTo ? 'O link chega em alguns minutos e vale por 1 hora.'
    : mode === 'email-code' && codeEmail ? 'Digite o código de 6 dígitos para concluir o acesso.'
    : MODE_DESCRIPTION[mode];

  let body;
  if (step === 'totp') {
    body = <TwoFactorStep busy={busy} loading={loading} error={errorNode} invalid={!!feedbackError} backup={backup} totpRef={totpRef} codeRef={codeRef}
      onVerify={code => void verify(code)} onToggleBackup={() => { setBackup(value => !value); setError(''); }} onEdit={() => setError('')}
      onSignOut={() => void guard(async () => { await signOutAccount(); window.location.replace('/portal/acesso'); })} />;
  } else if (mode === 'forgot') {
    body = <ForgotStep busy={busy} blocked={captchaBlocked} error={errorNode} message={errorNode ?? messageNode} sentTo={resetSentTo} resendIn={resendIn} emailRef={emailRef} captcha={captchaWidget}
      onSubmit={email => void requestReset(email)} onResend={() => { if (resetSentTo && resendIn === 0) void requestReset(resetSentTo, true); }}
      onOtherEmail={() => goMode('forgot')} onBack={() => goMode('login')} />;
  } else if (mode === 'email-code') {
    body = <EmailCodeStep busy={busy} blocked={captchaBlocked} error={errorNode} emailRef={emailRef} captcha={captchaWidget} onBack={() => goMode('login')}
      onSubmit={email => void sendCode(email).then(sent => { if (sent) setCodeEmail(email); })}
      challenge={codeEmail && <>{errorNode}<EmailCodeChallenge email={codeEmail} onSuccess={finishLogin} onAuthenticating={() => phase('loading')} onError={() => phase('error')}
        onTwoFactor={() => { phase('idle'); setCodeEmail(null); setStep('totp'); }} onChangeEmail={() => goMode('email-code')}
        resendBlocked={busy || captchaBlocked} captcha={captchaWidget} onResend={() => sendCode(codeEmail)} /></>} />;
  } else {
    body = <PasswordStep busy={busy} blocked={captchaBlocked} loading={loading} rejected={passwordRejected} error={errorNode} message={messageNode}
      emailRef={emailRef} passwordRef={passwordRef} captcha={captchaWidget} onEdit={clearCredentialError}
      onSubmit={(email, password) => void signIn(email, password)} onForgot={() => goMode('forgot')} onEmailCode={() => goMode('email-code')} onPasskey={() => void passkeyLogin()} />;
  }

  return <AuthShell mode="fixed">
    <AuthSheetPanel titleId="login-title" title={title} description={description} phase={authPhase} onConfirmed={() => window.location.replace(destination)}
      footer={<><nav aria-label="Links legais" className={styles.legal}>{LEGAL.map(([url, label]) => <Link key={url} href={url}>{label}</Link>)}</nav><Link href="/" className={styles.back}>Voltar ao site</Link></>}>
      {body}
    </AuthSheetPanel>
  </AuthShell>;
}
