import type { ReactNode } from 'react';
import Link from 'next/link';
import { type AuthPhase } from './AuthTransition';
import { AuthShell } from './AuthShell';
import { AuthSheetPanel } from './AuthSheetPanel';
import styles from './AuthForm.module.css';

/** Recuperação de senha na mesma folha do login. */
export function CustomerAuthPanel({ title, titleId, description, children, phase, onConfirmed }: {
  title: string; titleId: string; description: string; children: ReactNode; phase?: AuthPhase; onConfirmed?: () => void;
}) {
  return <AuthShell mode="fixed">
    <AuthSheetPanel titleId={titleId} title={title} description={description} phase={phase} onConfirmed={onConfirmed}
      pendingLabel="Salvando nova senha. Aguarde." successLabel="Senha atualizada."
      footer={<><p className={styles.help}>Precisa de ajuda? <a href="mailto:suporte@b2wide.com.br">Fale com a B2WIDE</a></p><Link href="/portal/acesso" className={styles.back}>Voltar ao login</Link></>}>
      {children}
    </AuthSheetPanel>
  </AuthShell>;
}
