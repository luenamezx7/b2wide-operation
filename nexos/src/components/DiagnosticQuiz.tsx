'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { ArrowLeft, ArrowUpRight, RotateCcw, X } from 'lucide-react';
import { useLocale } from '@/lib/locale';
import { commercialHref } from '@/lib/commercial';
import { diagnosticMessage } from '@/config/solutions';
import { DIAGNOSTIC_QUESTIONS, DIAGNOSTIC_SOLUTIONS, diagnose, diagnosisMessage, type Answers, type SolutionId } from '@/lib/diagnosis';
import { useScrollLock } from './useScrollLock';
import styles from './DiagnosticQuiz.module.css';

const TOTAL = DIAGNOSTIC_QUESTIONS.length;
const LETTERS = ['A', 'B', 'C', 'D'] as const;
const CLOSE_MS = 160;

/**
 * Five questions, then a rule-built diagnosis that continues on WhatsApp.
 * Nothing is stored or sent anywhere: the answers only shape the message.
 */
export function DiagnosticQuiz({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, locale } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  useScrollLock(open);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      delete dialog.dataset.closing;
      if (!dialog.open) dialog.showModal();
      requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
      return;
    }
    if (!dialog.open) return;
    dialog.dataset.closing = '';
    const timer = window.setTimeout(() => {
      dialog.close();
      delete dialog.dataset.closing;
      // Every opening starts over: a half-answered quiz is not worth resuming.
      setStep(0);
      setAnswers([]);
      returnFocus.current?.focus({ preventScroll: true });
    }, CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (open) headingRef.current?.focus({ preventScroll: true });
  }, [step, open]);

  const choose = (option: number) => {
    setAnswers(current => { const next = current.slice(0, step); next[step] = option; return next; });
    setStep(current => Math.min(current + 1, TOTAL));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (step >= TOTAL || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toUpperCase();
    const index = /^[1-4]$/.test(key) ? Number(key) - 1 : LETTERS.indexOf(key as (typeof LETTERS)[number]);
    if (index < 0 || index > 3) return;
    event.preventDefault();
    choose(index);
  };

  // The dialog box itself is only hit outside the panel: that is the backdrop.
  const onBackdrop = (event: MouseEvent<HTMLDialogElement>) => { if (event.target === event.currentTarget) onClose(); };

  const done = step >= TOTAL && answers.length === TOTAL;
  const result = done ? diagnose(answers as unknown as Answers, locale) : null;
  const question = DIAGNOSTIC_QUESTIONS[Math.min(step, TOTAL - 1)];

  return (
    <dialog
      ref={dialogRef}
      id="diagnostic-quiz"
      className={styles.dialog}
      aria-labelledby="diagnostic-quiz-title"
      data-lenis-prevent
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={onBackdrop}
      onKeyDown={onKeyDown}
    >
      <div className={styles.panel}>
        <div className={styles.header}>
          <p id="diagnostic-quiz-title" className={styles.title}>{t('Diagnóstico do seu negócio')}</p>
          <button type="button" className={styles.close} aria-label={t('Fechar')} onClick={onClose}><X size={18} aria-hidden="true" /></button>
        </div>
        <div className={styles.progress} role="progressbar" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={Math.min(step + 1, TOTAL)} aria-label={`${t('Pergunta')} ${Math.min(step + 1, TOTAL)} ${t('de')} ${TOTAL}`}>
          {DIAGNOSTIC_QUESTIONS.map((item, index) => <span key={item.id} data-state={index < step ? 'done' : index === step ? 'current' : 'todo'} />)}
        </div>

        <div className={styles.body} key={done ? 'result' : step}>
          {result ? (
            <>
              <h2 ref={headingRef} tabIndex={-1} className={styles.heading}>{t('Seu diagnóstico')}</h2>
              <ul className={styles.solutions}>
                {[result.primary, result.secondary].filter((id): id is SolutionId => Boolean(id)).map((id, index) => (
                  <li key={id} data-main={index === 0 || undefined}>
                    <i aria-hidden="true" />
                    <span>{DIAGNOSTIC_SOLUTIONS[id].name[locale]}</span>
                    {DIAGNOSTIC_SOLUTIONS[id].developing ? <em className={styles.devTag}><b aria-hidden="true" />{t('Em desenvolvimento')}</em> : null}
                  </li>
                ))}
              </ul>
              <p className={styles.text}>{result.text}</p>
              <p className={styles.note}>{t('Orientação inicial; a equipe confirma com você no WhatsApp.')}</p>
            </>
          ) : (
            <>
              <p className={styles.step}>{t('Pergunta')} {step + 1} {t('de')} {TOTAL}</p>
              <h2 ref={headingRef} tabIndex={-1} id="diagnostic-quiz-question" className={styles.heading}>{question.title[locale]}</h2>
              <div role="group" aria-labelledby="diagnostic-quiz-question" className={styles.options}>
                {question.options.map((option, index) => (
                  <button key={option.pt} type="button" className={styles.option} aria-pressed={answers[step] === index} onClick={() => choose(index)}>
                    <span className={styles.letter} aria-hidden="true">{LETTERS[index]}</span>
                    <span>{option[locale]}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <div className={styles.footer}>
          <button type="button" className={styles.ghost} disabled={step === 0} onClick={() => setStep(current => Math.max(current - 1, 0))}>
            <ArrowLeft size={16} aria-hidden="true" />{t('Voltar')}
          </button>
          {result ? (
            <div className={styles.actions}>
              <button type="button" className={styles.ghost} onClick={() => { setAnswers([]); setStep(0); }}><RotateCcw size={15} aria-hidden="true" />{t('Refazer')}</button>
              <a className={styles.primary} href={commercialHref(diagnosisMessage(answers as unknown as Answers, locale))} target="_blank" rel="noopener noreferrer" data-cta-section="diagnostico-resultado">
                {t('Continuar no WhatsApp')}<ArrowUpRight size={17} aria-hidden="true" />
              </a>
            </div>
          ) : (
            <a className={styles.skip} href={commercialHref(t(diagnosticMessage))} target="_blank" rel="noopener noreferrer" data-cta-section="diagnostico-pular">{t('Pular e falar direto')}</a>
          )}
        </div>
      </div>
    </dialog>
  );
}

export default DiagnosticQuiz;
