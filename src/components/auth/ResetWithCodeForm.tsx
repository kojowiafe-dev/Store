'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, KeyRound, Mail, RefreshCw } from 'lucide-react';
import { requestPasswordReset, resetPasswordWithCode } from '@/actions/auth.actions';
import { getErrorMessage } from '@/lib/constants';
import { validateStrongPassword } from '@/lib/password-policy';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useToast } from '@/components/ui/Toast';
import { PasswordRules } from '@/components/auth/PasswordRules';

const inputClass =
  'w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-accent focus:ring-4 focus:ring-accent/10 transition-all font-normal placeholder:text-ink-subtle';

interface ResetWithCodeFormProps {
  initialEmail?: string;
  /** Skip straight to "enter code" when the email was already sent. */
  codeAlreadySent?: boolean;
  /** Lets the page show which step the user is on. */
  onStepChange?: (step: 'email' | 'code') => void;
}

/**
 * Two-step password reset by email code:
 * 1. Enter email → Supabase sends the "Reset Password" email with a code.
 * 2. Enter code + new password → resetPasswordWithCode verifies and updates.
 */
export function ResetWithCodeForm({
  initialEmail = '',
  codeAlreadySent = false,
  onStepChange,
}: ResetWithCodeFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [step, setStepState] = useState<'email' | 'code'>(
    codeAlreadySent && initialEmail ? 'code' : 'email'
  );
  const setStep = (next: 'email' | 'code') => {
    setStepState(next);
    onStepChange?.(next);
  };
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

    const pwCheck = validateStrongPassword(newPassword);
    if (!pwCheck.valid) {
      setErrorMessage(pwCheck.error);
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
          <div>
            <label htmlFor="reset-email" className="block text-xs font-semibold text-ink mb-1.5">
              Account email address
            </label>
            <div className="relative flex items-center group">
              <Mail
                className="absolute left-3.5 w-4 h-4 text-ink-subtle group-focus-within:text-accent transition-colors pointer-events-none"
                strokeWidth={1.75}
              />
              <input
                id="reset-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@st.ug.edu.gh"
                className={`${inputClass} pl-10 py-3`}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-green group w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full text-xs sm:text-sm font-semibold duration-200 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            <span>{loading ? 'Sending code...' : 'Send verification code'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>

          {email.trim().includes('@') && (
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setStep('code');
                }}
                className="text-xs font-medium text-ink-muted hover:text-ink hover:underline cursor-pointer"
              >
                Already have a code? Enter it now
              </button>
            </div>
          )}
        </form>
      ) : (
        <form onSubmit={handleReset} className="space-y-4">
          {/* Recipient email chip */}
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-surface-muted/70 border border-line">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-xl bg-accent/12 text-accent flex items-center justify-center shrink-0">
                <Mail className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-ink-subtle">
                  Code sent to
                </p>
                <p className="text-xs font-semibold text-ink truncate">{email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setErrorMessage(null);
              }}
              className="text-[11px] font-semibold text-ink-muted hover:text-ink px-2.5 py-1 rounded-full bg-surface border border-line transition-colors shrink-0 cursor-pointer"
            >
              Change
            </button>
          </div>

          {/* Tactile OTP Code Input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="reset-code" className="text-xs font-semibold text-ink flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-accent" />
                <span>Verification code</span>
              </label>
              <span className="text-[10px] font-medium text-ink-subtle">
                Expires in 1 hour
              </span>
            </div>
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
              placeholder="00000000"
              className="w-full px-4 py-3.5 rounded-2xl border border-line-strong bg-surface-muted/45 focus:bg-surface focus:outline-none focus:border-accent focus:ring-4 focus:ring-accent/10 transition-all text-xl sm:text-2xl tracking-[0.42em] text-center font-mono font-bold tabular-nums text-ink placeholder:text-ink-subtle/40"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5">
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
          </div>

          <PasswordRules password={newPassword} confirm={confirmPassword} />

          <button
            type="submit"
            disabled={loading}
            className="btn-green group w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full text-xs sm:text-sm font-semibold duration-200 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            <span>{loading ? 'Updating password...' : 'Update password'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <div className="flex items-center justify-between pt-1 text-xs text-ink-muted">
            <button
              type="button"
              onClick={() => void sendCode()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 font-medium hover:text-ink transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              <span>Resend code</span>
            </button>
            <span className="text-[11px] text-ink-subtle">
              Check spam if not in inbox
            </span>
          </div>
        </form>
      )}
    </div>
  );
}
