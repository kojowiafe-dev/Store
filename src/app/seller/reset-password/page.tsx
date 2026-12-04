'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  KeyRound,
  Lock,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getErrorMessage } from '@/lib/constants';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useToast } from '@/components/ui/Toast';
import { ResetWithCodeForm } from '@/components/auth/ResetWithCodeForm';
import { PasswordRules } from '@/components/auth/PasswordRules';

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
  // Which step of the emailed-code flow the form is showing (for the stepper).
  const [codeStep, setCodeStep] = useState<'email' | 'code' | null>(null);
  const loginHref = codeFlow.fromAdmin ? '/admin/login' : '/seller/login';
  const portalName = codeFlow.fromAdmin ? 'Admin Console' : 'Seller Portal';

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
          const email = searchParams.get('email') ?? '';
          const sent = searchParams.get('sent') === '1';
          setCodeFlow({ email, sent, fromAdmin: searchParams.get('from') === 'admin' });
          setCodeStep(sent && email ? 'code' : 'email');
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

  // Stepper: the link flow (from the email button) skips straight to step 2.
  const currentStep = done ? 3 : hasSession || codeStep === 'code' ? 2 : 1;
  const steps = hasSession
    ? [
        { title: 'Link verified', desc: 'Recovery link confirmed from your inbox' },
        { title: 'New password', desc: 'Choose a strong 8+ character password' },
        { title: 'Back inside', desc: `Continue straight to ${portalName}` },
      ]
    : [
        { title: 'Confirm email', desc: 'We send a one-time code to your inbox' },
        { title: 'Code & password', desc: 'Enter the code and set your new password' },
        { title: 'Back inside', desc: `Sign in securely to ${portalName}` },
      ];

  const formHeading = done
    ? 'Your password is updated'
    : hasSession
      ? 'Choose a new password'
      : currentStep === 2
        ? 'Enter your email code'
        : 'Reset your password';

  const formSubtitle = done
    ? 'Everything is locked in. Use your new password next time you sign in.'
    : hasSession
      ? 'Your reset link checked out. Pick a fresh password for your account.'
      : currentStep === 2
        ? 'Paste the one-time code from your inbox, then choose a new password.'
        : "Enter the email tied to your Campus Store account and we'll send a one-time verification code.";

  const stepEyebrow = done
    ? 'RECOVERY COMPLETE'
    : `STEP 0${currentStep} OF 03`;

  return (
    <div className="max-w-5xl mx-auto py-2 sm:py-6 space-y-4 animate-fade-up min-w-0">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={loginHref}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to {portalName} sign in</span>
        </Link>

        <Link
          href={codeFlow.fromAdmin ? '/seller/login' : '/admin/login'}
          className="text-xs font-medium text-ink-muted hover:text-ink px-3 py-1 rounded-full bg-surface border border-line transition-colors"
        >
          {codeFlow.fromAdmin ? 'Seller Sign In' : 'Admin Console'}
        </Link>
      </div>

      {/* Main Editorial Split Container */}
      <div className="rounded-[32px] bg-surface border border-line shadow-float overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-w-0">
        {/* Left Botanical Aurora Panel */}
        <div className="lg:col-span-5 min-w-0 hero-mesh text-white p-6 sm:p-8 flex flex-col justify-between gap-6 relative overflow-hidden">
          {/* Subtle Architectural Ambient Geometry */}
          <div className="animate-float-slow absolute -right-16 -top-16 w-56 h-56 bg-emerald-300/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -left-20 bottom-10 w-52 h-52 bg-lime-300/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -right-24 -bottom-24 w-64 h-64 rounded-full border border-white/[0.08] pointer-events-none" />
          <div className="absolute -right-12 -bottom-12 w-40 h-40 rounded-full border border-emerald-200/[0.08] pointer-events-none" />

          {/* Header Copy */}
          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-medium bg-white/10 backdrop-blur-md text-white/95 border border-white/15">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-300" />
                </span>
                <span>Account Recovery &middot; {portalName}</span>
              </div>

              <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 shadow-[inset_0_1px_0_rgb(255_255_255/0.2)] flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4 text-emerald-200" />
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight leading-[1.1] text-white">
                {done ? 'Back in ' : 'Recover your '}
                <span className="font-serif italic font-normal text-gradient-green">
                  {done ? 'control.' : 'access.'}
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-white/75 leading-relaxed font-normal">
                {codeFlow.fromAdmin
                  ? 'Verify your administrator email with a one-time code to regain protected console access.'
                  : 'Get back into your Campus Store storefront in moments with a single-use email code.'}
              </p>
            </div>
          </div>

          {/* Frosted Glass Vertical Stepper (Desktop & Tablet) */}
          <div className="relative z-10 hidden sm:block rounded-2xl bg-white/[0.06] backdrop-blur-xl border border-white/12 p-4 sm:p-5 shadow-[inset_0_1px_0_rgb(255_255_255/0.12)]">
            <ol className="space-y-4" aria-label="Password reset progress">
              {steps.map((step, i) => {
                const n = i + 1;
                const complete = n < currentStep || done;
                const active = n === currentStep && !done;
                const isLast = i === steps.length - 1;
                return (
                  <li
                    key={step.title}
                    className="relative flex items-start gap-3.5"
                    aria-current={active ? 'step' : undefined}
                  >
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={`absolute left-[13px] top-7 bottom-[-16px] w-px transition-colors duration-300 ${
                          complete ? 'bg-emerald-300/60' : 'bg-white/15'
                        }`}
                      />
                    )}
                    <span
                      className={`relative z-10 inline-flex items-center justify-center w-7 h-7 rounded-full text-[11px] font-bold shrink-0 transition-all duration-300 ${
                        complete
                          ? 'bg-emerald-300 text-emerald-950 shadow-[0_0_16px_rgb(110_231_183/0.45)]'
                          : active
                            ? 'bg-white text-emerald-950 ring-4 ring-emerald-300/25'
                            : 'bg-white/10 text-white/55 border border-white/15'
                      }`}
                    >
                      {complete ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : `0${n}`}
                    </span>
                    <div className="pt-0.5 min-w-0">
                      <p
                        className={`text-xs font-semibold leading-tight transition-colors ${
                          complete || active ? 'text-white' : 'text-white/55'
                        }`}
                      >
                        {step.title}
                      </p>
                      <p
                        className={`text-[11px] leading-relaxed mt-0.5 transition-colors ${
                          complete || active ? 'text-white/75' : 'text-white/40'
                        }`}
                      >
                        {step.desc}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Bottom Campus Trust Strip */}
          <div className="relative z-10 hidden lg:flex items-center justify-between pt-4 border-t border-white/15 text-[11px] text-white/70">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-300" />
              <span>University of Ghana &middot; Legon</span>
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Single-use OTP</span>
            </span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 min-w-0 p-6 sm:p-9 lg:p-11 flex flex-col justify-between gap-6">
          <div className="max-w-md w-full mx-auto space-y-6 my-auto">
            {/* Compact Mobile Stepper */}
            <ol
              className="grid grid-cols-3 gap-2 sm:hidden"
              aria-label="Password reset progress"
            >
              {steps.map((step, i) => {
                const n = i + 1;
                const complete = n < currentStep || done;
                const active = n === currentStep && !done;
                return (
                  <li key={step.title} className="space-y-1">
                    <div
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        complete || active
                          ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                          : 'bg-line'
                      }`}
                    />
                    <span
                      className={`block text-[10px] font-semibold truncate ${
                        complete || active ? 'text-ink' : 'text-ink-subtle'
                      }`}
                    >
                      {n}. {step.title}
                    </span>
                  </li>
                );
              })}
            </ol>

            {/* Form Header */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-accent">
                {stepEyebrow}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                {formHeading}
              </h1>
              <p className="text-xs sm:text-sm text-ink-muted font-normal leading-relaxed">
                {formSubtitle}
              </p>
            </div>

            {errorMessage && (
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-400/10 border border-rose-200/80 dark:border-rose-400/25 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {done ? (
              <div className="space-y-5 pt-2 animate-scale-in">
                <div className="p-5 rounded-3xl bg-surface-muted/60 border border-line flex items-center gap-4">
                  <div className="relative shrink-0">
                    <div className="absolute inset-0 rounded-2xl bg-emerald-400/30 blur-lg" />
                    <div className="relative w-12 h-12 rounded-2xl btn-green flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-ink">Password changed</p>
                    <p className="text-xs text-ink-muted leading-relaxed">
                      Your new password is active right away across Campus Store.
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <Link
                    href={codeFlow.fromAdmin ? '/admin' : '/seller'}
                    className="btn-green group inline-flex w-full items-center justify-center gap-2 py-3 px-5 rounded-full text-xs sm:text-sm font-semibold duration-200 hover:-translate-y-0.5"
                  >
                    <span>{codeFlow.fromAdmin ? 'Open Admin Console' : 'Go to Seller Dashboard'}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                  <Link
                    href={loginHref}
                    className="btn-secondary inline-flex w-full items-center justify-center py-2.5 px-5 rounded-full text-xs font-medium transition-colors"
                  >
                    Back to sign in
                  </Link>
                </div>
              </div>
            ) : !ready ? (
              <div className="space-y-3 py-2" aria-label="Loading">
                <div className="h-3 w-2/3 rounded-full img-well" />
                <div className="h-11 rounded-xl img-well" />
                <div className="h-11 rounded-full img-well" />
              </div>
            ) : !hasSession ? (
              <ResetWithCodeForm
                initialEmail={codeFlow.email}
                codeAlreadySent={codeFlow.sent}
                onStepChange={setCodeStep}
              />
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="reset-new-password" className="block text-xs font-semibold text-ink mb-1.5">
                    New password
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
                  <label htmlFor="reset-confirm-password" className="block text-xs font-semibold text-ink mb-1.5">
                    Confirm new password
                  </label>
                  <PasswordInput
                    id="reset-confirm-password"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    placeholder="Re-enter your new password"
                    autoComplete="new-password"
                  />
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
              </form>
            )}
          </div>

          {/* Subtle Security Footer */}
          <div className="max-w-md w-full mx-auto pt-4 border-t border-line flex items-start gap-2 text-[11px] text-ink-subtle leading-relaxed">
            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-accent" />
            <span>
              Codes expire after 1 hour and work once. Campus Store staff will never ask for your code or password.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
