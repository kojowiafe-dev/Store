'use client';

import React, { useState, useTransition } from 'react';
import { GraduationCap, MailCheck, AlertCircle } from 'lucide-react';
import { requestUgStudentVerification } from '@/actions/seller.actions';

interface VerifyUgEmailCardProps {
  email: string;
  result?: 'success' | 'failed';
}

export function VerifyUgEmailCard({ email, result }: VerifyUgEmailCardProps) {
  const [isPending, startTransition] = useTransition();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(
    result === 'failed'
      ? 'That verification link was invalid or expired. Please request a new one and open it on this device.'
      : null
  );

  const handleSend = () => {
    setError(null);
    startTransition(async () => {
      const res = await requestUgStudentVerification();
      if (res.success) {
        setSent(true);
      } else {
        setError(res.error ?? 'Could not send the verification email.');
      }
    });
  };

  return (
    <section
      aria-labelledby="ug-verify-heading"
      className="rounded-2xl border border-ug-navy/15 dark:border-sky-400/30 bg-ug-navy/[0.03] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ug-navy/10 dark:bg-sky-400/10">
          <GraduationCap className="h-4 w-4 text-ug-navy dark:text-sky-300" aria-hidden />
        </span>
        <div className="space-y-1 text-xs text-ink-muted">
          <h2
            id="ug-verify-heading"
            className="text-sm font-semibold text-ink"
          >
            Get the UG Student Verified badge
          </h2>
          {sent ? (
            <p
              className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300"
              role="status"
            >
              <MailCheck className="h-3.5 w-3.5" aria-hidden />
              Link sent to <strong className="font-semibold">{email}</strong>.
              Open it on this device to finish.
            </p>
          ) : (
            <p className="leading-relaxed">
              Buyers trust verified students more. We&apos;ll email a one-time
              link to <strong className="font-semibold">{email}</strong> to
              confirm it&apos;s yours.
            </p>
          )}
          {error && (
            <p className="flex items-center gap-1.5 text-rose-700 dark:text-rose-300" role="alert">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
              {error}
            </p>
          )}
        </div>
      </div>
      {!sent && (
        <button
          type="button"
          onClick={handleSend}
          disabled={isPending}
          className="btn-primary inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-60 shrink-0"
        >
          {isPending ? 'Sending…' : 'Send verification link'}
        </button>
      )}
    </section>
  );
}
