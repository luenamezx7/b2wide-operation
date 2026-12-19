'use client';

import { useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import { ArrowRight, ArrowUpFromLine, CircleAlert, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import styles from './AuthForm.module.css';

type InputProps = Omit<ComponentProps<'input'>, 'id'> & { id: string; label: string; hint?: ReactNode; invalid?: boolean; ref?: Ref<HTMLInputElement> };

/** Rótulo acima e campo em pílula: a peça base de todas as etapas. */
export function AuthField({ id, label, hint, invalid, className, ref, ...input }: InputProps) {
  const describedBy = [input['aria-describedby'], hint ? `${id}-hint` : ''].filter(Boolean).join(' ') || undefined;
  return <div className={styles.field} data-invalid={invalid || undefined}>
    <label htmlFor={id} className={styles.label}>{label}</label>
    <input ref={ref} id={id} {...input} aria-invalid={invalid || undefined} aria-describedby={describedBy} className={cn(styles.pill, className)} />
    {hint && <p id={`${id}-hint`} className={styles.hint}>{hint}</p>}
  </div>;
}

/**
 * Senha com mostrar/ocultar (mantém foco e seleção ao alternar) e aviso de
 * Caps Lock que não desloca o campo. `trailing` fica à direita do aviso
 * (ex.: "Esqueceu a senha?").
 */
export function PasswordField({ id, label, hint, invalid, className, ref, capsLockId, trailing, disabled, ...input }: Omit<InputProps, 'type'> & { capsLockId?: string; trailing?: ReactNode }) {
  const own = useRef<HTMLInputElement>(null);
  const selection = useRef<{ start: number | null; end: number | null; direction: 'forward' | 'backward' | 'none' | null } | null>(null);
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  useLayoutEffect(() => {
    const previous = selection.current, field = own.current;
    selection.current = null;
    if (!previous || !field) return;
    field.focus({ preventScroll: true });
    if (previous.start !== null && previous.end !== null) field.setSelectionRange(previous.start, previous.end, previous.direction ?? 'none');
  }, [visible]);
  function setRefs(node: HTMLInputElement | null) {
    own.current = node;
    if (typeof ref === 'function') ref(node); else if (ref) ref.current = node;
  }
  function toggle() {
    const field = own.current;
    if (field && document.activeElement === field) selection.current = { start: field.selectionStart, end: field.selectionEnd, direction: field.selectionDirection };
    setVisible(value => !value);
  }
  const detect = (event: KeyboardEvent<HTMLInputElement>) => setCapsLock(event.getModifierState('CapsLock'));
  const describedBy = [input['aria-describedby'], capsLock && capsLockId ? capsLockId : '', hint ? `${id}-hint` : ''].filter(Boolean).join(' ') || undefined;
  return <div className={styles.field} data-invalid={invalid || undefined}>
    <label htmlFor={id} className={styles.label}>{label}</label>
    <div className={styles.passwordControl}>
      <input ref={setRefs} id={id} type={visible ? 'text' : 'password'} disabled={disabled} {...input}
        onKeyDown={event => { detect(event); input.onKeyDown?.(event); }} onKeyUp={event => { detect(event); input.onKeyUp?.(event); }}
        onBlur={event => { setCapsLock(false); input.onBlur?.(event); }}
        aria-invalid={invalid || undefined} aria-describedby={describedBy} className={cn(styles.pill, styles.passwordInput, className)} />
      <button type="button" className={styles.reveal} disabled={disabled}
        onPointerDown={event => { if (document.activeElement === own.current) event.preventDefault(); }} onClick={toggle}
        aria-controls={id} aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={visible}>
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </div>
    {hint && <p id={`${id}-hint`} className={styles.hint}>{hint}</p>}
    {(capsLockId || trailing) && <div className={styles.passwordMeta}>
      {capsLockId ? <span id={capsLockId} className={styles.capsLock} role="status" aria-live="polite">{capsLock && <><ArrowUpFromLine size={13} aria-hidden="true" />Caps Lock ativado</>}</span> : <span />}
      {trailing}
    </div>}
  </div>;
}

/** Botão principal rosa em pílula. `arrow` mostra a seta de avançar. */
export function AuthSubmit({ children, loading, arrow = true, className, ...button }: ComponentProps<'button'> & { loading?: boolean; arrow?: boolean }) {
  return <button type="submit" {...button} aria-busy={button['aria-busy'] ?? (loading || undefined)} className={cn(styles.submit, className)} data-loading={loading || undefined}>
    {loading ? <LoaderCircle size={18} className={styles.spin} aria-hidden="true" /> : null}
    <span>{children}</span>
    {arrow && !loading ? <ArrowRight size={18} aria-hidden="true" /> : null}
  </button>;
}

/** Ação alternativa em pílula com contorno. */
export function AuthSecondary({ className, ...button }: ComponentProps<'button'>) {
  return <button type="button" {...button} className={cn(styles.secondary, className)} />;
}

/** Ação de texto rosa-claro (ex.: "Esqueceu a senha?", "Voltar ao login"). */
export function AuthTextButton({ className, ...button }: ComponentProps<'button'>) {
  return <button type="button" {...button} className={cn(styles.textButton, className)} />;
}

/** Erro dentro do formulário, ao lado dos campos. */
export function AuthError({ id, children }: { id: string; children: ReactNode }) {
  return <p id={id} role="alert" aria-atomic="true" className={styles.error}><CircleAlert size={16} aria-hidden="true" />{children}</p>;
}
