'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Mail,
  MessageCircle,
  RefreshCw,
} from 'lucide-react';
import {
  loginSellerAccount,
  requestPasswordReset,
} from '@/actions/auth.actions';
import { getErrorMessage } from '@/lib/constants';
import { getSafeRedirectPath } from '@/lib/utils';
import { AuthSplitShell } from '@/components/auth/AuthSplitShell';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useToast } from '@/components/ui/Toast';

const LOGIN_HERO_IMAGE =
  'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=900&q=80';

function LoginForm() {
  const searchParams = useSearchParams();
  const toast = useToast();
  const next = searchParams.get('next') ?? '/seller';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resending, setResending] = useState(false);

  const exitResetMode = () => {
    setResetMode(false);
    setResetSent(false);
    setErrorMessage(null);
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const result = await requestPasswordReset(email);
      if (!result.success) {
        setErrorMessage(result.error);
        toast.error(result.error);
        setLoading(false);
        return;
      }
      setResetSent(true);
      toast.success('If an account exists, a reset code has been emailed.');
      setLoading(false);
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'Failed to send reset link.');
      setErrorMessage(msg);
      toast.error(msg);
      setLoading(false);
    }
  };

  const handleResendLink = async () => {
    setErrorMessage(null);
    setResending(true);

    try {
      const result = await requestPasswordReset(email);
      if (!result.success) {
        setErrorMessage(result.error);
        toast.error(result.error);
        setResending(false);
        return;
      }
      toast.success('Fresh reset code sent.');
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'Failed to resend reset link.');
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setResending(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const result = await loginSellerAccount({
        email,
        password,
      });

      if (!result.success) {
        setErrorMessage(result.error);
        toast.error(result.error);
        setLoading(false);
        return;
      }

      toast.success('Signed in successfully!');
      // Full page load, same reason as the admin login: router.refresh() right
      // after router.push() can cancel the navigation.
      window.location.assign(getSafeRedirectPath(next, result.data.redirectTo));
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'An unexpected error occurred.');
      setErrorMessage(msg);
      toast.error(msg);
      setLoading(false);
    }
  };

  const liveActivityCard = (
    <div className="rounded-2xl bg-surface/95 backdrop-blur-md text-ink p-4 border border-surface/70 shadow-glass space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-accent">
          <MessageCircle className="w-3 h-3" />
          <span>New WhatsApp Enquiry</span>
        </span>
        <span className="text-[11px] text-ink-subtle font-medium">Just now</span>
      </div>
      <p className="font-display text-sm font-bold text-ink leading-snug">
        2x Hot Jollof Rice &amp; Chilled Zobo
      </p>
      <div className="flex items-center justify-between text-xs pt-1 border-t border-line">
        <span className="text-ink-muted">Pickup: Porter&apos;s Lodge</span>
        <span className="font-display font-bold text-accent tabular-nums">GH₵80.00</span>
      </div>
    </div>
  );

  return (
    <AuthSplitShell
      mode="login"
      eyebrow="University of Ghana · Seller Portal"
      headline={
        <>
          Run your campus business,{' '}
          <span className="font-serif italic font-normal text-gradient-green">
            effortlessly.
          </span>
        </>
      }
      subtitle="Update your live stock, post 9:16 WhatsApp Status flyers, and manage orders from fellow UG students."
      heroImageUrl={LOGIN_HERO_IMAGE}
      heroImageAlt="Student seller preparing campus orders"
      visualCard={liveActivityCard}
      highlights={[
        {
          title: '1-Tap Live Status',
          description: 'Switch between Open Now, Pre-Order & Closed anytime.',
        },
        {
          title: '9:16 WhatsApp Flyers',
          description: 'Generate branded status graphics with QR codes in one tap.',
        },
        {
          title: 'Zero Commission',
          description: 'Buyers message and pay you directly on WhatsApp.',
        },
      ]}
    >
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            {resetMode ? 'Reset your password' : 'Welcome back'}
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted font-normal">
            {resetMode
              ? 'Enter your seller account email and we will send you a one-time code to reset your password.'
              : 'Sign in to your storefront dashboard to confirm stock and publish items.'}
          </p>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-400/10 border border-rose-200/80 dark:border-rose-400/25 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {resetMode ? (
          resetSent ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-400/10 border border-emerald-200/80 dark:border-emerald-400/25 flex items-start gap-2.5 text-xs text-emerald-950 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <div className="space-y-1.5 leading-relaxed">
                  <p className="font-semibold">Check your email inbox</p>
                  <p>
                    If <span className="font-mono font-semibold">{email.trim().toLowerCase()}</span> is registered, we&apos;ve emailed a reset code. Enter it on the next screen, or tap the link in the email.
                  </p>
                  <p className="text-[11px] text-emerald-900/80 dark:text-emerald-300">
                    Can&apos;t find it? Check your Spam or Junk folder.
                  </p>
                </div>
              </div>

              <Link
                href={`/seller/reset-password?sent=1&email=${encodeURIComponent(email.trim().toLowerCase())}`}
                className="btn-primary w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full text-xs sm:text-sm font-semibold"
              >
                <span>Enter code</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResendLink}
                  className="inline-flex items-center gap-1.5 font-semibold text-accent hover:underline disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                  <span>{resending ? 'Sending...' : 'Resend code'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResetSent(false);
                    setErrorMessage(null);
                  }}
                  className="font-medium text-ink-muted hover:text-ink cursor-pointer"
                >
                  Use a different email
                </button>
              </div>

              <button
                type="button"
                onClick={exitResetMode}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to sign in</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleRequestReset} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Account Email Address
                </label>
                <div className="relative flex items-center group">
                  <Mail
                    className="absolute left-3.5 w-4 h-4 text-ink-subtle group-focus-within:text-ink transition-colors pointer-events-none"
                    strokeWidth={1.75}
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="w-full text-xs sm:text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink focus:ring-4 focus:ring-ink/5 transition-all font-normal placeholder:text-ink-subtle"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary group w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-xs disabled:opacity-50 cursor-pointer"
              >
                <span>{loading ? 'Sending Reset Link...' : 'Send Reset Link'}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={exitResetMode}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to sign in</span>
              </button>
            </form>
          )
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Email Address
              </label>
              <div className="relative flex items-center group">
                <Mail
                  className="absolute left-3.5 w-4 h-4 text-ink-subtle group-focus-within:text-ink transition-colors pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full text-xs sm:text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink focus:ring-4 focus:ring-ink/5 transition-all font-normal placeholder:text-ink-subtle"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-ink">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetMode(true);
                    setResetSent(false);
                    setErrorMessage(null);
                  }}
                  className="text-[11px] font-semibold text-accent hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <PasswordInput
                id="login-password"
                value={password}
                onChange={setPassword}
                placeholder="Enter your password"
                autoComplete="current-password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary group w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <span>{loading ? 'Signing in...' : 'Sign In to Dashboard'}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </form>
        )}

        {/* Helpful Info Footer */}
        <div className="space-y-3 pt-2">
          <div className="p-3.5 rounded-2xl bg-canvas border border-line flex items-start gap-2.5 text-xs text-ink-muted">
            <GraduationCap className="w-4 h-4 text-ink shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Sign in with any email. The <strong className="font-semibold text-ink">UG Student Verified</strong> badge comes from confirming an <span className="font-mono text-ink">@st.ug.edu.gh</span> email from your dashboard.
            </p>
          </div>

          <p className="text-center text-xs text-ink-muted font-normal pt-1">
            New student seller?{' '}
            <Link
              href="/seller/register"
              className="font-semibold text-ink hover:underline"
            >
              Open a free storefront
            </Link>
          </p>
        </div>
      </div>
    </AuthSplitShell>
  );
}

export default function SellerLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[75vh] flex items-center justify-center text-xs text-ink-subtle">
          Loading seller portal...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
