'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Mail,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { loginAdminAccount } from '@/actions/auth.actions';
import { getErrorMessage } from '@/lib/constants';
import { getSafeRedirectPath } from '@/lib/utils';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useToast } from '@/components/ui/Toast';

function AdminLoginForm() {
  const searchParams = useSearchParams();
  const toast = useToast();

  const rawNext = searchParams.get('next');
  const next = rawNext && !rawNext.startsWith('/admin/login') ? rawNext : '/admin';
  const authErrorParam = searchParams.get('error');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    authErrorParam === 'not_admin'
      ? 'Your signed-in account does not have administrator access. Sign in with an authorized admin account or contact the Super Admin.'
      : null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const result = await loginAdminAccount({ email, password });

      if (!result.success) {
        setErrorMessage(result.error);
        toast.error(result.error);
        setLoading(false);
        return;
      }

      toast.success('Welcome to the Admin Console.');
      // Full page load instead of router.push() + router.refresh(): refresh()
      // re-renders the *current* route (/admin/login) and can cancel the push,
      // leaving you stuck here after a successful sign-in. A real navigation
      // also guarantees the proxy sees the session cookie the action just set.
      // `loading` stays true so the button keeps saying we're on our way.
      setRedirecting(true);
      window.location.assign(getSafeRedirectPath(next, result.data.redirectTo, '/admin'));
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'Unable to sign in to the Admin Console.');
      setErrorMessage(msg);
      toast.error(msg);
      setLoading(false);
    }
  };

  const opsHighlights = [
    {
      title: 'Seller Verification',
      description: 'Approve hall storefronts and award UG Student Verified badges.',
    },
    {
      title: 'Sponsored Boosts',
      description: 'Pin paid Featured Listings (3d) and Hall Storefronts (7d).',
    },
    {
      title: 'Community Moderation',
      description: 'Review buyer reports, sweep expired items, or restore listings.',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto py-2 sm:py-6 space-y-4 animate-fade-up min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Campus Store</span>
        </Link>

        <Link
          href="/seller/login"
          className="text-xs font-medium text-ink-muted hover:text-ink px-3 py-1 rounded-full bg-surface border border-line transition-colors"
        >
          Seller Login
        </Link>
      </div>

      <div className="rounded-[32px] bg-surface border border-line shadow-float overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-w-0">
        {/* Left Obsidian Operations Panel */}
        <div className="lg:col-span-5 min-w-0 bg-night text-white p-6 sm:p-8 flex flex-col justify-between gap-6 relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-44 h-44 bg-emerald-400/15 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-medium bg-white/10 text-white border border-white/15">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              <span>Pilot Coordinator Access</span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight leading-[1.12]">
              Campus Store{' '}
              <span className="font-serif italic font-normal text-emerald-300">
                Admin Console
              </span>
            </h2>

            <p className="text-xs sm:text-sm text-white/75 leading-relaxed font-normal">
              Manage University of Ghana storefronts, activate paid featured boosts, and keep the marketplace clean.
            </p>
          </div>

          <div className="relative z-10 space-y-3">
            {opsHighlights.map((item) => (
              <div key={item.title} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <span className="font-semibold text-white">{item.title}</span>
                  <span className="text-white/70"> — {item.description}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="relative z-10 hidden lg:flex items-center justify-between pt-4 border-t border-white/15 text-[11px] text-white/70">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-300" />
              <span>University of Ghana &middot; Legon</span>
            </span>
            <span className="text-emerald-300 font-medium">Protected Route</span>
          </div>
        </div>

        {/* Right Admin Sign-In Form */}
        <div className="lg:col-span-7 min-w-0 p-6 sm:p-9 lg:p-10 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-6">
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                Admin sign in
              </h1>
              <p className="text-xs sm:text-sm text-ink-muted font-normal">
                Sign in with an administrator profile to open pilot operations and moderation tools.
              </p>
            </div>

            {errorMessage && (
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-400/10 border border-amber-200/80 dark:border-amber-400/25 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Admin Email Address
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
                    placeholder="admin@st.ug.edu.gh"
                    className="w-full text-xs sm:text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink focus:ring-4 focus:ring-ink/5 transition-all font-normal placeholder:text-ink-subtle"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Password
                </label>
                <PasswordInput
                  id="admin-password"
                  value={password}
                  onChange={setPassword}
                  autoComplete="current-password"
                />
                <div className="mt-1.5 text-right">
                  <Link
                    href={`/seller/reset-password?from=admin${email ? `&email=${encodeURIComponent(email.trim().toLowerCase())}` : ''}`}
                    className="text-xs font-medium text-ink-muted hover:text-ink hover:underline"
                  >
                    Forgot or change password?
                  </Link>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary group w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-xs disabled:opacity-50 cursor-pointer"
              >
                <span>{redirecting
                    ? 'Opening Admin Console...'
                    : loading
                      ? 'Verifying admin access...'
                      : 'Sign In to Admin Console'}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </form>

            <div className="p-3.5 rounded-2xl bg-canvas border border-line text-xs text-ink-muted leading-relaxed">
              Restricted to authorized Campus Store administrators. Contact the Super Admin if you need access.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[75vh] flex items-center justify-center text-xs text-ink-subtle">
          Loading admin portal...
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
