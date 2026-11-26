'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  GraduationCap,
  Mail,
  MessageCircle,
} from 'lucide-react';
import { loginSellerAccount } from '@/actions/auth.actions';
import { getErrorMessage } from '@/lib/constants';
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
      router.push(next.startsWith('/') ? next : result.data.redirectTo);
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
      eyebrow="Jean Nelson AKA Hall · Seller Portal"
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
            Welcome back
          </h1>
          <p className="text-xs sm:text-sm text-[#57534E] font-normal">
            Sign in to your storefront dashboard to confirm stock and publish items.
          </p>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200/80 flex items-start gap-2.5 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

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
            <label className="block text-xs font-semibold text-[#141413] mb-1.5">
              Password
            </label>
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
