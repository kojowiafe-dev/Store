'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  AtSign,
  Building2,
  GraduationCap,
  Mail,
  Phone,
  Store,
} from 'lucide-react';
import {
  completeSellerRegistration,
  resendSignupCode,
  startSellerRegistration,
  type RegisterSellerInput,
} from '@/actions/auth.actions';
import { getErrorMessage, isUgStudentEmail, PILOT_HALL } from '@/lib/constants';
import { validateStrongPassword } from '@/lib/password-policy';
import {
  AuthSplitShell,
  LiveStorefrontPreviewCard,
} from '@/components/auth/AuthSplitShell';
import { PasswordRules } from '@/components/auth/PasswordRules';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useToast } from '@/components/ui/Toast';
import type { PublicHallOption } from '@/repositories/hall.repository';

const REGISTER_HERO_IMAGE =
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80';

interface SellerRegisterFormProps {
  halls: PublicHallOption[];
}

export function SellerRegisterForm({ halls }: SellerRegisterFormProps) {
  const router = useRouter();
  const toast = useToast();

  const hallOptions: PublicHallOption[] =
    halls.length > 0
      ? halls
      : [{ id: PILOT_HALL.id, name: PILOT_HALL.name, slug: PILOT_HALL.slug }];

  const [storeName, setStoreName] = useState('');
  const [storefrontSlug, setStorefrontSlug] = useState('');
  const [hallId, setHallId] = useState<string>(hallOptions[0].id);
  const [whatsappNumber, setWhatsappNumber] = useState('+233');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [storeDescription, setStoreDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Step 2 of sign-up: the 8-digit code emailed to the address above.
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [resent, setResent] = useState(false);

  const selectedHallName =
    hallOptions.find((h) => h.id === hallId)?.name ?? PILOT_HALL.name;

  const handleStoreNameChange = (name: string) => {
    setStoreName(name);
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50);
    setStorefrontSlug(slug);
  };

  const failWith = (message: string) => {
    setErrorMessage(message);
    toast.error(message);
    setLoading(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    const pwCheck = validateStrongPassword(password);
    if (!pwCheck.valid) {
      failWith(pwCheck.error);
      return;
    }

    const cleanedPhone = whatsappNumber.replace(/[\s\-()]/g, '').trim();
    const isValidGhanaPhone =
      /^\+233\d{9}$/.test(cleanedPhone) ||
      /^0\d{9}$/.test(cleanedPhone) ||
      /^233\d{9}$/.test(cleanedPhone);

    if (!isValidGhanaPhone) {
      failWith('Enter a valid Ghana WhatsApp number (e.g. +233501234567 or 0501234567).');
      return;
    }

    try {
      const result = await startSellerRegistration(formInput(cleanedPhone));
      if (!result.success) {
        failWith(result.error);
        return;
      }
      setCodeSentTo(result.data.sentTo);
      setCode('');
      setResent(false);
      setLoading(false);
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'An unexpected error occurred during registration.');
      failWith(msg.toLowerCase().includes('failed to fetch') ? 'Could not reach the server. Check your internet connection.' : msg);
    }
  };

  const formInput = (cleanedPhone?: string): RegisterSellerInput => ({
    storeName,
    storefrontSlug,
    hallId,
    whatsappNumber: cleanedPhone ?? whatsappNumber.replace(/[\s\-()]/g, '').trim(),
    email,
    password,
    storeDescription,
  });

  const handleConfirmCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);
    try {
      const result = await completeSellerRegistration(formInput(), code);
      if (!result.success) {
        failWith(result.error);
        return;
      }
      toast.success(result.data.ugVerified ? 'Store created, and UG Student Verified!' : 'Store created! Opening your dashboard…');
      router.push(result.data.ugVerified ? '/seller?ug_verification=success' : '/seller');
      router.refresh();
    } catch (err: unknown) {
      failWith(getErrorMessage(err, 'Could not finish sign-up right now.'));
    }
  };

  const handleResend = async () => {
    if (!codeSentTo) return;
    setErrorMessage(null);
    const result = await resendSignupCode(codeSentTo);
    if (result.success) setResent(true);
    else failWith(result.error);
  };

  const ugEmailDetected = isUgStudentEmail(email);

  if (codeSentTo) {
    const ug = isUgStudentEmail(codeSentTo);
    return (
      <div className="min-h-[75vh] flex flex-col justify-center max-w-md mx-auto px-4 py-8 animate-fade-up">
        <div className="surface-card overflow-hidden">
          <div className="hero-mesh text-white p-6 text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-white/15 backdrop-blur-md text-emerald-300 flex items-center justify-center mx-auto">
              <Mail className="w-6 h-6" />
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight">Check your email</h2>
            <p className="text-xs text-white/80">One last step to open {storeName}</p>
          </div>

          <form onSubmit={handleConfirmCode} className="p-6 sm:p-7 space-y-4">
            <p className="text-sm text-ink-muted leading-relaxed">
              We sent an 8-digit code to <span className="font-semibold text-ink break-all">{codeSentTo}</span>. Enter it to
              create your store. Not in your inbox? Check the <span className="font-semibold text-ink">Junk</span> folder.
            </p>
            {ug && (
              <p className="flex items-start gap-1.5 p-3 rounded-xl bg-canvas border border-line text-xs text-ink-muted leading-relaxed">
                <GraduationCap className="w-4 h-4 shrink-0 text-accent" />
                <span>
                  This is a UG student email, so entering the code also gives your store the{' '}
                  <span className="font-semibold text-ink">UG Student Verified</span> badge.
                </span>
              </p>
            )}
            {errorMessage && (
              <p role="alert" className="flex items-start gap-1.5 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {errorMessage}
              </p>
            )}
            <label htmlFor="signup-code" className="block text-xs font-semibold text-ink">
              Sign-up code
            </label>
            <input
              id="signup-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9 ]*"
              maxLength={9}
              required
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="00000000"
              className="w-full text-center text-lg tracking-[0.35em] font-semibold px-3.5 py-3 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink focus:ring-4 focus:ring-ink/5"
            />
            <button
              type="submit"
              disabled={loading || code.replace(/\D/g, '').length < 6}
              className="btn-primary inline-flex w-full items-center justify-center gap-1.5 py-3 rounded-full text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {loading ? 'Creating your store…' : 'Create my store'}
              <ArrowRight className="w-4 h-4" />
            </button>
            <div className="flex items-center justify-between text-xs">
              <button type="button" onClick={handleResend} className="font-medium text-ink underline underline-offset-2">
                {resent ? 'New code sent' : 'Send a new code'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCodeSentTo(null);
                  setErrorMessage(null);
                }}
                className="text-ink-muted hover:text-ink"
              >
                Change email
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <AuthSplitShell
      mode="register"
      eyebrow="2-Minute Storefront Launch"
      headline={
        <>
          Turn your hall hustle into a{' '}
          <span className="font-serif italic font-normal text-emerald-300">
            verified
          </span>{' '}
          storefront.
        </>
      }
      subtitle="Create your clean campus catalog, share your link in hall WhatsApp groups, and receive structured student orders."
      heroImageUrl={REGISTER_HERO_IMAGE}
      heroImageAlt="Campus food and fashion storefront preview"
      visualCard={
        <LiveStorefrontPreviewCard
          storeName={storeName}
          storefrontSlug={storefrontSlug}
          hallName={selectedHallName}
          email={email}
          storeDescription={storeDescription}
        />
      }
      highlights={[
        {
          title: 'Personal Storefront Link',
          description: 'Share /store/your-name across hall groups and Status.',
        },
        {
          title: 'Multi-Item Order Builder',
          description: 'Buyers send clean itemized WhatsApp orders with GH₵ totals.',
        },
        {
          title: 'UG Student Verified Badge',
          description: 'Confirm an @st.ug.edu.gh email from your dashboard to earn it.',
        },
      ]}
    >
      <div className="space-y-5">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Open Your Storefront
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted font-normal">
            Launch your student storefront across University of Ghana campus halls.
          </p>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-400/10 border border-rose-200/80 dark:border-rose-400/25 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          {/* Row 1: Store Name + WhatsApp */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Store Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center group">
                <Store
                  className="absolute left-3.5 w-4 h-4 text-ink-subtle group-focus-within:text-ink transition-colors pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => handleStoreNameChange(e.target.value)}
                  placeholder="e.g. Ama's Kitchen"
                  className="w-full text-xs sm:text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink focus:ring-4 focus:ring-ink/5 transition-all font-normal placeholder:text-ink-subtle"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                WhatsApp Number <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center group">
                <Phone
                  className="absolute left-3.5 w-4 h-4 text-ink-subtle group-focus-within:text-ink transition-colors pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  type="tel"
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="+233501234567 or 0501234567"
                  className="w-full text-xs sm:text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink focus:ring-4 focus:ring-ink/5 transition-all font-normal placeholder:text-ink-subtle"
                />
              </div>
            </div>
          </div>

          {/* Row 2: Store Handle + Hall */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
            <div className="sm:col-span-7">
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Store URL Handle <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center text-xs text-ink-muted bg-canvas/60 rounded-xl border border-line-strong px-3 py-2.5 focus-within:bg-surface focus-within:border-ink focus-within:ring-4 focus-within:ring-ink/5 transition-all">
                <AtSign className="w-3.5 h-3.5 text-ink-subtle mr-1.5 shrink-0" />
                <span className="shrink-0 font-mono text-ink-subtle">/store/</span>
                <input
                  type="text"
                  required
                  value={storefrontSlug}
                  onChange={(e) =>
                    setStorefrontSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
                  }
                  placeholder="amas-kitchen"
                  className="w-full bg-transparent text-ink text-xs font-semibold focus:outline-none ml-0.5"
                />
              </div>
            </div>

            <div className="sm:col-span-5">
              <label
                htmlFor="register-hall"
                className="block text-xs font-semibold text-ink mb-1.5"
              >
                Campus Hall <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center group">
                <Building2
                  className="absolute left-3 w-4 h-4 text-ink-subtle group-focus-within:text-ink transition-colors pointer-events-none"
                  strokeWidth={1.75}
                />
                <select
                  id="register-hall"
                  required
                  value={hallId}
                  onChange={(e) => setHallId(e.target.value)}
                  className="w-full text-xs sm:text-sm pl-9 pr-3 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink focus:ring-4 focus:ring-ink/5 transition-all font-medium text-ink cursor-pointer"
                >
                  {hallOptions.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Row 3: Email + Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Email <span className="text-rose-500">*</span>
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
                  placeholder="you@example.com"
                  className="w-full text-xs sm:text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink focus:ring-4 focus:ring-ink/5 transition-all font-normal placeholder:text-ink-subtle"
                />
              </div>
              {/* The badge is never automatic: it needs a confirmed @st.ug.edu.gh inbox. */}
              <p className="mt-1.5 flex items-start gap-1 text-[11px] leading-snug text-ink-muted">
                <GraduationCap className="w-3.5 h-3.5 shrink-0 mt-px text-accent" />
                <span>
                  {ugEmailDetected
                    ? 'UG email: after signing up, confirm it from your dashboard to get the UG Student Verified badge.'
                    : 'Any email works. For the UG Student Verified badge, confirm an @st.ug.edu.gh email from your dashboard later.'}
                </span>
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Password <span className="text-rose-500">*</span>
              </label>
              <PasswordInput
                id="register-password"
                value={password}
                onChange={setPassword}
                minLength={8}
                placeholder="Strong password (8+ chars)"
                autoComplete="new-password"
              />
            </div>
          </div>

          <PasswordRules password={password} />

          {/* Store Bio */}
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Store Bio <span className="text-ink-subtle font-normal">(Optional)</span>
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={storeDescription}
              onChange={(e) => setStoreDescription(e.target.value)}
              placeholder="Describe what you sell, your hall pickup spot, or order hours..."
              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink focus:ring-4 focus:ring-ink/5 transition-all resize-none font-normal placeholder:text-ink-subtle"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary group w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-xs disabled:opacity-50 cursor-pointer"
          >
            <span>{loading ? 'Creating Storefront...' : 'Launch My Storefront'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </form>

        <div className="pt-3 border-t border-line text-center text-xs text-ink-muted font-normal">
          <span>Already registered? </span>
          <Link
            href="/seller/login"
            className="font-semibold text-ink hover:underline"
          >
            Sign in to your dashboard
          </Link>
        </div>
      </div>
    </AuthSplitShell>
  );
}
