'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Store, AlertCircle, Phone, AtSign, ArrowRight, Building2 } from 'lucide-react';
import { completeStorefrontSetup } from '@/actions/auth.actions';
import { getErrorMessage, PILOT_HALL } from '@/lib/constants';
import {
  AuthSplitShell,
  LiveStorefrontPreviewCard,
} from '@/components/auth/AuthSplitShell';
import { useToast } from '@/components/ui/Toast';
import type { PublicHallOption } from '@/repositories/hall.repository';

interface CompleteStorefrontSetupProps {
  userEmail?: string;
  initialStoreName?: string;
  initialWhatsapp?: string;
  halls?: PublicHallOption[];
}

const SETUP_HERO_IMAGE =
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80';

function toHandle(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
}

export function CompleteStorefrontSetup({
  userEmail,
  initialStoreName = '',
  initialWhatsapp = '+233',
  halls = [],
}: CompleteStorefrontSetupProps) {
  const router = useRouter();
  const toast = useToast();

  const hallOptions: PublicHallOption[] =
    halls.length > 0
      ? halls
      : [{ id: PILOT_HALL.id, name: PILOT_HALL.name, slug: PILOT_HALL.slug }];

  const [storeName, setStoreName] = useState(initialStoreName);
  const [storefrontSlug, setStorefrontSlug] = useState(() => toHandle(initialStoreName));
  const [hallId, setHallId] = useState<string>(hallOptions[0].id);
  const [whatsappNumber, setWhatsappNumber] = useState(initialWhatsapp || '+233');
  const [storeDescription, setStoreDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedHallName =
    hallOptions.find((h) => h.id === hallId)?.name ?? PILOT_HALL.name;

  const handleStoreNameChange = (name: string) => {
    setStoreName(name);
    setStorefrontSlug(toHandle(name));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const result = await completeStorefrontSetup({
        storeName,
        storefrontSlug,
        hallId,
        whatsappNumber,
        storeDescription,
      });

      if (!result.success) {
        setErrorMessage(result.error);
        toast.error(result.error);
        setLoading(false);
        return;
      }

      toast.success('Storefront setup complete!');
      router.refresh();
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'Failed to complete storefront setup.');
      setErrorMessage(msg);
      toast.error(msg);
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      mode="setup"
      eyebrow="Finish Storefront Setup"
      headline={
        <>
          One last step before you{' '}
          <span className="font-serif italic font-normal text-emerald-300">
            go live.
          </span>
        </>
      }
      subtitle="Claim your storefront URL, campus hall, and WhatsApp number so UG students can message your store."
      heroImageUrl={SETUP_HERO_IMAGE}
      heroImageAlt="Student storefront setup preview"
      visualCard={
        <LiveStorefrontPreviewCard
          storeName={storeName}
          storefrontSlug={storefrontSlug}
          hallName={selectedHallName}
          email={userEmail}
          storeDescription={storeDescription}
        />
      }
      highlights={[
        {
          title: 'Instant Store Link',
          description: 'Your public catalog opens right after saving.',
        },
        {
          title: 'Direct WhatsApp Orders',
          description: 'Buyers contact your verified WhatsApp number directly.',
        },
      ]}
    >
      <div className="space-y-5">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141413]">
            Complete Storefront Setup
          </h1>
          <p className="text-xs sm:text-sm text-[#57534E] font-normal">
            {userEmail
              ? `Signed in as ${userEmail}. Finish setting up your hall storefront below.`
              : 'Finish setting up your University of Ghana hall storefront to start listing items.'}
          </p>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200/80 flex items-start gap-2.5 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                Store Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center group">
                <Store
                  className="absolute left-3.5 w-4 h-4 text-[#8A847A] group-focus-within:text-[#141413] transition-colors pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => handleStoreNameChange(e.target.value)}
                  placeholder="e.g. Ama's Kitchen"
                  className="w-full text-xs sm:text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413] focus:ring-4 focus:ring-[#141413]/5 transition-all font-normal placeholder:text-[#8A847A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                WhatsApp Number <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center group">
                <Phone
                  className="absolute left-3.5 w-4 h-4 text-[#8A847A] group-focus-within:text-[#141413] transition-colors pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  type="tel"
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="+233501234567 or 0501234567"
                  className="w-full text-xs sm:text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413] focus:ring-4 focus:ring-[#141413]/5 transition-all font-normal placeholder:text-[#8A847A]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
            <div className="sm:col-span-7">
              <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                Store URL Handle <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center text-xs text-[#57534E] bg-[#F6F4EF]/60 rounded-xl border border-[#E2DDD3] px-3 py-2.5 focus-within:bg-white focus-within:border-[#141413] focus-within:ring-4 focus-within:ring-[#141413]/5 transition-all">
                <AtSign className="w-3.5 h-3.5 text-[#8A847A] mr-1.5 shrink-0" />
                <span className="shrink-0 font-mono text-[#8A847A]">/store/</span>
                <input
                  type="text"
                  required
                  value={storefrontSlug}
                  onChange={(e) =>
                    setStorefrontSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
                  }
                  className="w-full bg-transparent text-[#141413] text-xs font-semibold focus:outline-none ml-0.5"
                />
              </div>
            </div>

            <div className="sm:col-span-5">
              <label
                htmlFor="setup-hall"
                className="block text-xs font-semibold text-[#141413] mb-1.5"
              >
                Campus Hall <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center group">
                <Building2
                  className="absolute left-3 w-4 h-4 text-[#8A847A] group-focus-within:text-[#141413] transition-colors pointer-events-none"
                  strokeWidth={1.75}
                />
                <select
                  id="setup-hall"
                  required
                  value={hallId}
                  onChange={(e) => setHallId(e.target.value)}
                  className="w-full text-xs sm:text-sm pl-9 pr-3 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413] focus:ring-4 focus:ring-[#141413]/5 transition-all font-medium text-[#141413] cursor-pointer"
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

          <div>
            <label className="block text-xs font-semibold text-[#141413] mb-1.5">
              Store Bio <span className="text-[#8A847A] font-normal">(Optional)</span>
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={storeDescription}
              onChange={(e) => setStoreDescription(e.target.value)}
              placeholder="Describe your offerings, hall pickup spot, or order hours..."
              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413] focus:ring-4 focus:ring-[#141413]/5 transition-all resize-none font-normal placeholder:text-[#8A847A]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="group w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full text-xs sm:text-sm font-semibold text-white bg-[#141413] hover:bg-[#2A2926] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-xs disabled:opacity-50 cursor-pointer"
          >
            <span>{loading ? 'Saving Storefront...' : 'Save & Launch Storefront'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </form>
      </div>
    </AuthSplitShell>
  );
}
