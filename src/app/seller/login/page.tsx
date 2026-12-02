'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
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
  const router = useRouter();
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
      toast.success('If an account exists, a password reset link has been emailed.');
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
      toast.success('Fresh password reset link sent.');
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
      router.push(getSafeRedirectPath(next, result.data.redirectTo));
      router.refresh();
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'An unexpected error occurred.');
      setErrorMessage(msg);
      toast.error(msg);
      setLoading(false);
    }
  };

  const liveActivityCard = (
    <div className="rounded-2xl bg-white/95 backdrop-blur-md text-[#141413] p-4 border border-white/70 shadow-glass space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#0F7A5A]">
          <MessageCircle className="w-3 h-3" />
          <span>New WhatsApp Enquiry</span>
        </span>
        <span className="text-[10px] text-[#8A847A] font-medium">Just now</span>
      </div>
      <p className="font-display text-sm font-bold text-[#141413] leading-snug">
        2x Hot Jollof Rice &amp; Chilled Zobo
      </p>
      <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E7E3DA]">
        <span className="text-[#57534E]">Pickup: Porter&apos;s Lodge</span>
        <span className="font-display font-bold text-[#0F7A5A] tabular-nums">GH₵80.00</span>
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
          <span className="font-serif italic font-normal text-emerald-300">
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
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141413]">
            {resetMode ? 'Reset your password' : 'Welcome back'}
          </h1>
          <p className="text-xs sm:text-sm text-[#57534E] font-normal">
            {resetMode
              ? 'Enter your seller account email and we will send you a password reset link.'
              : 'Sign in to your storefront dashboard to confirm stock and publish items.'}
          </p>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200/80 flex items-start gap-2.5 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {resetMode ? (
          resetSent ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-start gap-2.5 text-xs text-emerald-950">
                <CheckCircle2 className="w-4 h-4 text-[#0F7A5A] shrink-0 mt-0.5" />
                <div className="space-y-1.5 leading-relaxed">
                  <p className="font-semibold">Check your email inbox</p>
                  <p>
                    If <span className="font-mono font-semibold">{email.trim().toLowerCase()}</span> is registered, tap the <strong>Reset Password</strong> link in that email to set a new password.
                  </p>
                  <p className="text-[11px] text-emerald-900/80">
                    Can&apos;t find it? Check your Spam or Junk folder.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResendLink}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#0F7A5A] hover:underline disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                  <span>{resending ? 'Sending...' : 'Resend link'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResetSent(false);
                    setErrorMessage(null);
                  }}
                  className="font-medium text-[#57534E] hover:text-[#141413] cursor-pointer"
                >
                  Use a different email
                </button>
              </div>

              <button
                type="button"
                onClick={exitResetMode}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#141413] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to sign in</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleRequestReset} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Account Email Address
                </label>
                <div className="relative flex items-center group">
                  <Mail
                    className="absolute left-3.5 w-4 h-4 text-[#8A847A] group-focus-within:text-[#141413] transition-colors pointer-events-none"
                    strokeWidth={1.75}
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. kwame@st.ug.edu.gh"
                    className="w-full text-xs sm:text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413] focus:ring-4 focus:ring-[#141413]/5 transition-all font-normal placeholder:text-[#8A847A]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full text-xs sm:text-sm font-semibold text-white bg-[#141413] hover:bg-[#2A2926] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-xs disabled:opacity-50 cursor-pointer"
              >
                <span>{loading ? 'Sending Reset Link...' : 'Send Reset Link'}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={exitResetMode}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#141413] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to sign in</span>
              </button>
            </form>
          )
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                Email Address
              </label>
              <div className="relative flex items-center group">
                <Mail
                  className="absolute left-3.5 w-4 h-4 text-[#8A847A] group-focus-within:text-[#141413] transition-colors pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. kwame@st.ug.edu.gh"
                  className="w-full text-xs sm:text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413] focus:ring-4 focus:ring-[#141413]/5 transition-all font-normal placeholder:text-[#8A847A]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-[#141413]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetMode(true);
                    setResetSent(false);
                    setErrorMessage(null);
                  }}
                  className="text-[11px] font-semibold text-[#0F7A5A] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <PasswordInput
                id="login-password"
                value={password}
                onChange={setPassword}
                autoComplete="current-password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full text-xs sm:text-sm font-semibold text-white bg-[#141413] hover:bg-[#2A2926] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <span>{loading ? 'Signing in...' : 'Sign In to Dashboard'}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </form>
        )}

        {/* Helpful Info Footer */}
        <div className="space-y-3 pt-2">
          <div className="p-3.5 rounded-2xl bg-[#F6F4EF] border border-[#E7E3DA] flex items-start gap-2.5 text-xs text-[#57534E]">
            <GraduationCap className="w-4 h-4 text-[#141413] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Sign in with your <span className="font-mono text-[#141413]">@st.ug.edu.gh</span> email to display the <strong className="font-semibold text-[#141413]">UG Student Verified</strong> trust badge on your storefront.
            </p>
          </div>

          <p className="text-center text-xs text-[#57534E] font-normal pt-1">
            New student seller?{' '}
            <Link
              href="/seller/register"
              className="font-semibold text-[#141413] hover:underline"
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
        <div className="min-h-[75vh] flex items-center justify-center text-xs text-[#8A847A]">
          Loading seller portal...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
