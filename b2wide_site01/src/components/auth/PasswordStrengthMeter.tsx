'use client';

/**
 * Medidor de força de senha.
 * Avalia comprimento, maiúsculas, minúsculas, números e símbolos.
 * Cada nível acende uma barra a mais, todas na cor do nível:
 * "Excelente" acende as cinco.
 */
import { evaluatePassword } from '@/lib/auth/password-strength';

const BAR_COUNT = 5;
const LEVEL_COLORS = [
  'bg-red-500',
  'bg-orange-500',
  'bg-amber-400',
  'bg-lime-400',
  'bg-emerald-400',
] as const;

export function PasswordStrengthMeter({ password, id }: { password: string; id?: string }) {
  if (!password) return null;
  const { score, label, requirements } = evaluatePassword(password);
  const lit = score + 1;
  const color = LEVEL_COLORS[score];
  return (
    <div id={id} className="space-y-2" aria-live="polite" data-password-strength data-score={score}>
      <div className="flex gap-1" role="presentation">
        {Array.from({ length: BAR_COUNT }, (_, index) => (
          <span
            key={index}
            data-lit={index < lit}
            className={`h-1.5 flex-1 rounded-full transition-colors ${index < lit ? color : 'bg-ink/10'}`}
          />
        ))}
      </div>
      <p className="text-xs text-ink/70">
        Força da senha: <span className="font-medium text-ink">{label}</span>
      </p>
      <ul className="grid gap-1 text-xs text-ink/70 sm:grid-cols-2">
        {requirements.map((req) => (
          <li key={req.id} data-met={req.met} className={req.met ? 'text-emerald-600 dark:text-emerald-400' : undefined}>
            <span aria-hidden="true">{req.met ? '✓' : '○'}</span> {req.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
