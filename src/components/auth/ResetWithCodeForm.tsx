'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Mail } from 'lucide-react';
import { requestPasswordReset, resetPasswordWithCode } from '@/actions/auth.actions';
import { getErrorMessage } from '@/lib/constants';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useToast } from '@/components/ui/Toast';

const inputClass =
  'w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink focus:ring-4 focus:ring-ink/5 transition-all font-normal placeholder:text-ink-subtle';

interface ResetWithCodeFormProps {
  initialEmail?: string;
  /** Skip straight to "enter code" when the email was already sent. */
  codeAlreadySent?: boolean;
  loginHref: string;
}

/**
 * Two-step password reset by email code:
 * 1. Enter email → Supabase sends the "Reset Password" email with a code.
 * 2. Enter code + new password → resetPasswordWithCode verifies and updates.
 */
export function ResetWithCodeForm({
  initialEmail = '',
  codeAlreadySent = false,
  loginHref,
}: ResetWithCodeFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [step, setStep] = useState<'email' | 'code'>(
    codeAlreadySent && initialEmail ? 'code' : 'email'
  );
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const sendCode = async () => {
    setErrorMessage(null);
    setLoading(true);
    try {
      const result = await requestPasswordReset(email);
      if (!result.success) {
        setErrorMessage(result.error);
        return;
      }
      setStep('code');
      toast.success('If an account exists for that email, a reset code is on its way.');
    } catch (err: unknown) {
      setErrorMessage(getErrorMessage(err, 'Failed to send reset code.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSendCode = (e: React.FormEvent) => {
    e.preventDefault();
    void sendCode();
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (newPassword.length < 8) {
      setErrorMessage('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('New password and confirmation do not match.');
      return;
    }

    setLoading(true);
    try {
      const result = await resetPasswordWithCode({ email, code, newPassword });
      if (!result.success) {
        setErrorMessage(result.error);
        return;
      }
      toast.success('Password updated. Sign in with your new password.');
      router.push(result.data.redirectTo);
    } catch (err: unknown) {
      setErrorMessage(getErrorMessage(err, 'Failed to reset password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-400/10 border border-rose-200/80 dark:border-rose-400/25 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {step === 'email' ? (
        <form onSubmit={handleSendCode} className="space-y-4">
          <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
            Enter your account email. We&apos;ll send you a one-time code to set a new password.
          </p>
          <div>
            <label htmlFor="reset-email" className="block text-xs font-semibold text-ink mb-1.5">
              Email
            </label>
            <input
              id="reset-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full text-xs sm:text-sm font-semibold disabled:opacity-50 cursor-pointer"
          >
            <Mail className="w-4 h-4" />
            <span>{loading ? 'Sending code...' : 'Email me a code'}</span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleReset} className="space-y-4">
          <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
            Enter the code we emailed to <span className="font-semibold text-ink">{email}</span>,
            then choose a new password. The code expires in 1 hour.
          </p>
          <div>
            <label htmlFor="reset-code" className="block text-xs font-semibold text-ink mb-1.5">
              Code from email
            </label>
            <input
              id="reset-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9 ]{6,12}"
              maxLength={12}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^\d ]/g, ''))}
              placeholder="12345678"
              className={`${inputClass} tracking-[0.3em] text-center font-semibold`}
            />
          </div>
          <div>
            <label htmlFor="reset-code-new-password" className="block text-xs font-semibold text-ink mb-1.5">
              New password
            </label>
            <PasswordInput
              id="reset-code-new-password"
              value={newPassword}
              onChange={setNewPassword}
              placeholder="At least 8 characters"
              autoComplete="new-password"
            />
          </div>
          <div>
            <label htmlFor="reset-code-confirm-password" className="block text-xs font-semibold text-ink mb-1.5">
              Confirm new password
            </label>
            <PasswordInput
              id="reset-code-confirm-password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Re-enter your new password"
              autoComplete="new-password"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary group w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full text-xs sm:text-sm font-semibold disabled:opacity-50 cursor-pointer"
          >
            <span>{loading ? 'Updating password...' : 'Update password'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <button
              type="button"
              onClick={() => void sendCode()}
              disabled={loading}
              className="font-medium hover:underline disabled:opacity-50 cursor-pointer"
            >
              Send a new code
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setErrorMessage(null);
              }}
              className="font-medium hover:underline cursor-pointer"
            >
              Use a different email
            </button>
          </div>
        </form>
      )}

      <p className="text-center text-xs text-ink-muted">
        <Link href={loginHref} className="font-medium hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
