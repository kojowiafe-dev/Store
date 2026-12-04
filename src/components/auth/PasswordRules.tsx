import React from 'react';
import { Check } from 'lucide-react';

interface PasswordRulesProps {
  password: string;
  confirm: string;
}

/**
 * Live checklist under a "new password" form. It only shows what the form
 * already enforces on submit (8+ characters, both fields match), so users
 * see the rules before they hit an error rather than after.
 */
export function PasswordRules({ password, confirm }: PasswordRulesProps) {
  const rules = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'Both passwords match', met: confirm.length > 0 && password === confirm },
  ];

  return (
    <ul className="flex flex-wrap gap-2" aria-live="polite">
      {rules.map((rule) => (
        <li
          key={rule.label}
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
