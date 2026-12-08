'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { GraduationCap, MailCheck, AlertCircle } from 'lucide-react';
import { confirmUgEmailCode, requestUgEmailCode } from '@/actions/seller.actions';

interface VerifyUgEmailCardProps {
  /** The seller's sign-in email (pre-filled when it is already a UG address). */
  email: string;
  /** 'failed' when an older emailed verification link didn't work. */
  result?: 'success' | 'failed';
}

/** The rule, stated the same way everywhere the badge is offered. */
const CRITERIA =
  'The UG Student Verified badge shows buyers you’re a current University of Ghana student. You get it by confirming an @st.ug.edu.gh email you can open.';

/**
 * UG student mail is on Microsoft 365, whose link scanners can use up one-time
 * links before the student clicks them. A typed 6-digit code can't be
 * consumed that way, so every seller verifies with a code.
 */
export function VerifyUgEmailCard({ email, result }: VerifyUgEmailCardProps) {
  return (
    <section
      aria-labelledby="ug-verify-heading"
      className="rounded-2xl border border-ug-navy/15 dark:border-sky-400/30 bg-ug-navy/[0.03] p-4 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ug-navy/10 dark:bg-sky-400/10">
          <GraduationCap className="h-4 w-4 text-ug-navy dark:text-sky-300" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 space-y-1 text-xs text-ink-muted">
          <h2 id="ug-verify-heading" className="text-sm font-semibold text-ink">
            Get the UG Student Verified badge
          </h2>
          <p className="leading-relaxed">{CRITERIA}</p>
          {result === 'failed' && (
            <ErrorLine text="That verification link didn’t work. Use a code instead: it’s quicker." />
          )}
          <CodeFlow signInEmail={email} />
        </div>
      </div>
    </section>
  );
}

/** Confirm a UG inbox with a 6-digit code (pre-filled with a UG sign-in email). */
function CodeFlow({ signInEmail }: { signInEmail: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const signInIsUg = /@st\.ug\.edu\.gh$/i.test(signInEmail.trim());
  const [ugEmail, setUgEmail] = useState(signInIsUg ? signInEmail.trim().toLowerCase() : '');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const send = () => {
    setError(null);
    startTransition(async () => {
      const res = await requestUgEmailCode(ugEmail);
      if (res.success) {
        setUgEmail(res.data?.sentTo ?? ugEmail);
        setCode('');
        setStep('code');
      } else {
        setError(res.error ?? 'Could not send the code.');
      }
    });
  };

  const verify = () => {
    setError(null);
    startTransition(async () => {
      const res = await confirmUgEmailCode(code);
      // Lands on the dashboard's "You're UG Student Verified" banner.
      if (res.success) router.replace('/seller?ug_verification=success');
      else setError(res.error ?? 'Could not verify the code.');
    });
  };

  const input =
    'w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-line-strong bg-surface focus:outline-none focus:border-ink focus:ring-4 focus:ring-ink/5 transition-all placeholder:text-ink-subtle';

  if (step === 'email') {
    return (
      <form
        className="space-y-2 pt-1"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        {!signInIsUg && (
          <p className="leading-relaxed">
            You&apos;ll keep signing in with <strong className="font-semibold">{signInEmail}</strong>; this only checks your
            student inbox.
          </p>
        )}
        <div className="flex flex-col sm:flex-row gap-2">
          <label htmlFor="ug-email" className="sr-only">
            Your student email
          </label>
          <input
            id="ug-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={ugEmail}
            onChange={(e) => setUgEmail(e.target.value)}
            placeholder="you@st.ug.edu.gh"
            className={input}
          />
          <button
            type="submit"
            disabled={isPending || !ugEmail.trim()}
            className="btn-primary inline-flex items-center justify-center rounded-full px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-60 shrink-0"
          >
            {isPending ? 'Sending…' : 'Send code'}
          </button>
        </div>
        {error && <ErrorLine text={error} />}
      </form>
    );
  }

  return (
    <form
      className="space-y-2 pt-1"
      onSubmit={(e) => {
        e.preventDefault();
        verify();
      }}
    >
      <p className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300" role="status">
        <MailCheck className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <span>
          We sent a 6-digit code to <strong className="font-semibold">{ugEmail}</strong>. It expires in 15 minutes.
        </span>
      </p>
      <p className="leading-relaxed">Not in your inbox? Check the <strong className="font-semibold">Junk</strong> folder in Outlook.</p>
      <div className="flex flex-col sm:flex-row gap-2">
        <label htmlFor="ug-code" className="sr-only">
          Verification code
        </label>
        <input
          id="ug-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]*"
          maxLength={7}
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="000000"
          className={`${input} tracking-[0.3em] font-semibold`}
        />
        <button
          type="submit"
          disabled={isPending || code.replace(/\D/g, '').length !== 6}
          className="btn-primary inline-flex items-center justify-center rounded-full px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-60 shrink-0"
        >
          {isPending ? 'Checking…' : 'Verify'}
        </button>
      </div>
      {error && <ErrorLine text={error} />}
      <button
        type="button"
        onClick={() => {
          setError(null);
          setStep('email');
        }}
        className="text-xs font-medium text-ink underline underline-offset-2"
      >
        Use a different email or send a new code
      </button>
    </form>
  );
}

function ErrorLine({ text }: { text: string }) {
  return (
    <p className="flex items-center gap-1.5 text-rose-700 dark:text-rose-300" role="alert">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
      {text}
    </p>
  );
}
