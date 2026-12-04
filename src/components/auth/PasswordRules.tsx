import React from 'react';
import { Check } from 'lucide-react';
import { getPasswordChecks } from '@/lib/password-policy';

interface PasswordRulesProps {
  password: string;
  /** Omit on single-field signup forms; pass confirm value on reset/change forms. */
  confirm?: string;
}

/**
 * Live checklist under a password creation/reset form. Reflects the exact
 * rules enforced on submit (8+ chars, lowercase, uppercase, number, symbol,
 * and optional confirmation match).
 */
export function PasswordRules({ password, confirm }: PasswordRulesProps) {
  const baseRules = getPasswordChecks(password);
  const rules =
    confirm !== undefined
      ? [
          ...baseRules,
          {
            id: 'match',
            label: 'Passwords match',
            met: confirm.length > 0 && password === confirm,
          },
        ]
      : baseRules;

  return (
    <ul className="flex flex-wrap gap-1.5" aria-live="polite">
      {rules.map((rule) => (
        <li
          key={rule.id}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all duration-200 ${
            rule.met
              ? 'bg-emerald-500/10 border-emerald-500/25 text-accent'
              : 'bg-surface-muted/50 border-line text-ink-subtle'
          }`}
        >
          <span
            className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-full border transition-all duration-200 ${
              rule.met
                ? 'btn-green border-transparent'
                : 'border-line-heavy bg-surface'
            }`}
          >
            <Check
              className={`w-2.5 h-2.5 transition-opacity ${rule.met ? 'opacity-100' : 'opacity-0'}`}
              strokeWidth={3}
            />
          </span>
          <span>{rule.label}</span>
          <span className="sr-only">{rule.met ? '(done)' : '(not yet)'}</span>
        </li>
      ))}
    </ul>
  );
}
