'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, CheckCircle2, KeyRound } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getErrorMessage } from '@/lib/constants';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useToast } from '@/components/ui/Toast';
import { ResetWithCodeForm } from '@/components/auth/ResetWithCodeForm';

export default function ResetPasswordPage() {
  const toast = useToast();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Query params for the code flow: ?email=…&sent=1&from=admin
  const [codeFlow, setCodeFlow] = useState({ email: '', sent: false, fromAdmin: false });
  const loginHref = codeFlow.fromAdmin ? '/admin/login' : '/seller/login';

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (!active) return;
      // Only a recovery link opens the direct "new password" form. An ordinary
      // signed-in session must not: changing a password then requires the
      // emailed code (ResetWithCodeForm), so an unlocked laptop isn't enough.
      if (event === 'PASSWORD_RECOVERY') {
        setHasSession(true);
      }
    });

    const init = async () => {
      try {
        const searchParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        if (active) {
          setCodeFlow({
            email: searchParams.get('email') ?? '',
            sent: searchParams.get('sent') === '1',
            fromAdmin: searchParams.get('from') === 'admin',
          });
        }

        const linkError =
          searchParams.get('error_description') || hashParams.get('error_description');
        if (linkError) {
          if (active) {
            setErrorMessage(linkError.replace(/\+/g, ' '));
            setHasSession(false);
          }
          return;
        }

        const code = searchParams.get('code');
        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (!active) return;
          if (exchangeError) {
            setErrorMessage(
              exchangeError.message ||
                'This password reset link is invalid or has expired. Request a new one.'
            );
          } else {
            // The code in the URL came from the reset email, so this is a recovery session.
            setHasSession(true);
          }
        }
      } catch (err: unknown) {
        if (active) {
          setErrorMessage(
            getErrorMessage(err, 'Unable to verify your password reset link.')
          );
        }
      } finally {
        if (active) setReady(true);
      }
    };

    init();
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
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
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });

      if (error) {
        const msg = getErrorMessage(error, 'Failed to reset password.');
        setErrorMessage(msg);
        toast.error(msg);
        setLoading(false);
        return;
      }

      setDone(true);
      toast.success('Password updated successfully!');
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'Failed to reset password.');
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex flex-col justify-center max-w-md mx-auto px-4 py-8 animate-fade-up">
      <div className="surface-card overflow-hidden">
        <div className="hero-mesh text-white p-6 text-center space-y-2">
          <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md text-emerald-300 flex items-center justify-center mx-auto">
            <KeyRound className="w-5 h-5" />
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
            Set a New Password
          </h1>
          <p className="text-xs text-white/80">
            Campus Store &middot; {codeFlow.fromAdmin ? 'Admin Console' : 'University of Ghana Seller Portal'}
          </p>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-400/10 border border-rose-200/80 dark:border-rose-400/25 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {done ? (
            <div className="space-y-4 text-center">
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-400/10 border border-emerald-200/80 dark:border-emerald-400/25 flex flex-col items-center gap-2 text-xs text-emerald-900 dark:text-emerald-300">
                <CheckCircle2 className="w-6 h-6 text-accent" />
                <p className="font-semibold text-sm">Password Updated</p>
                <p className="text-ink-muted leading-relaxed">
                  Your Campus Store password has been changed. You can now access your seller dashboard.
                </p>
              </div>
              <Link
                href="/seller"
                className="btn-primary inline-flex w-full items-center justify-center gap-2 py-3 px-5 rounded-full text-xs sm:text-sm font-semibold transition-colors"
              >
                <span>Go to Seller Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/seller/login"
                className="inline-flex w-full items-center justify-center py-2.5 px-5 rounded-full text-xs font-medium text-ink-muted hover:text-ink border border-line hover:bg-canvas transition-colors"
              >
                Back to Seller Login
              </Link>
            </div>
          ) : !ready ? (
            <div className="py-6 text-center text-xs text-ink-subtle">
              Loading...
            </div>
          ) : !hasSession ? (
            <ResetWithCodeForm
              initialEmail={codeFlow.email}
              codeAlreadySent={codeFlow.sent}
              loginHref={loginHref}
            />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  New Password
                </label>
                <PasswordInput
                  id="reset-new-password"
                  value={newPassword}
                  onChange={setNewPassword}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Confirm New Password
                </label>
                <PasswordInput
                  id="reset-confirm-password"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  placeholder="Re-enter your new password"
                  autoComplete="new-password"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary group w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-xs disabled:opacity-50 cursor-pointer"
              >
                <span>{loading ? 'Updating Password...' : 'Update Password'}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <p className="text-center text-xs text-ink-muted">
                <Link href="/seller/login" className="font-medium hover:underline">
                  Return to Seller Login
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
