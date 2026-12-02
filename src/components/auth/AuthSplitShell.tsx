import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowLeft,
  CheckCircle2,
  GraduationCap,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { isUgStudentEmail, PILOT_HALL } from '@/lib/constants';

export interface AuthHighlight {
  title: string;
  description: string;
}

interface AuthSplitShellProps {
  mode: 'login' | 'register' | 'setup';
  eyebrow: string;
  headline: React.ReactNode;
  subtitle: string;
  heroImageUrl: string;
  heroImageAlt: string;
  visualCard?: React.ReactNode;
  highlights: AuthHighlight[];
  children: React.ReactNode;
}

export function AuthSplitShell({
  mode,
  eyebrow,
  headline,
  subtitle,
  heroImageUrl,
  heroImageAlt,
  visualCard,
  highlights,
  children,
}: AuthSplitShellProps) {
  return (
    <div className="max-w-5xl mx-auto py-2 sm:py-6 space-y-4 animate-fade-up">
      {/* Top Bar: Back link + Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#141413] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Campus Store</span>
        </Link>

        {(mode === 'login' || mode === 'register') && (
          <div className="inline-flex items-center bg-white border border-[#E7E3DA] rounded-full p-1 text-xs shadow-2xs">
            <Link
              href="/seller/login"
              className={`px-3.5 py-1 rounded-full transition-colors ${
                mode === 'login'
                  ? 'bg-[#141413] text-white font-semibold'
                  : 'text-[#57534E] hover:text-[#141413] font-medium'
              }`}
            >
              Sign In
            </Link>
            <Link
              href="/seller/register"
              className={`px-3.5 py-1 rounded-full transition-colors ${
                mode === 'register'
                  ? 'bg-[#141413] text-white font-semibold'
                  : 'text-[#57534E] hover:text-[#141413] font-medium'
              }`}
            >
              Open Storefront
            </Link>
          </div>
        )}
      </div>

      {/* Main Split Container */}
      <div className="rounded-[32px] bg-white border border-[#E7E3DA] shadow-float overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Visual Showcase Panel */}
        <div className="lg:col-span-5 min-w-0 hero-mesh text-white p-6 sm:p-8 flex flex-col justify-between gap-6 relative overflow-hidden">
          {/* Atmospheric Background Photo + Gradient Scrim */}
          <div className="absolute inset-0 pointer-events-none">
            <Image
              src={heroImageUrl}
              alt={heroImageAlt}
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover opacity-20 mix-blend-luminosity"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#111827]/75 via-[#111827]/80 to-[#0B1726]/95" />
          </div>

          {/* Ambient Glow */}
          <div className="animate-float-slow absolute -right-12 -top-12 w-44 h-44 bg-emerald-400/20 rounded-full blur-2xl pointer-events-none" />

          {/* Header Copy */}
          <div className="relative z-10 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-medium bg-white/10 backdrop-blur-md text-white/95 border border-white/15">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              <span>{eyebrow}</span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight leading-[1.12] text-white">
              {headline}
            </h2>

            <p className="text-xs sm:text-sm text-white/75 leading-relaxed font-normal">
              {subtitle}
            </p>
          </div>

          {/* Floating Liquid-Glass Visual Card */}
          {visualCard && <div className="relative z-10">{visualCard}</div>}

          {/* Key Benefits (hidden on very small screens to keep form above the fold) */}
          <div className="relative z-10 hidden sm:space-y-3 sm:block pt-1">
            {highlights.map((item) => (
              <div key={item.title} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <span className="font-semibold text-white">{item.title}</span>
                  <span className="text-white/70"> — {item.description}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Campus Trust Strip */}
          <div className="relative z-10 hidden lg:flex items-center justify-between pt-4 border-t border-white/15 text-[11px] text-white/70">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-300" />
              <span>{PILOT_HALL.name} &middot; UG Legon</span>
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
              <Sparkles className="w-3 h-3" />
              <span>0% Commission</span>
            </span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 min-w-0 p-6 sm:p-9 lg:p-10 flex flex-col justify-center">
          {children}
        </div>
      </div>
    </div>
  );
}

interface LiveStorefrontPreviewCardProps {
  storeName: string;
  storefrontSlug: string;
  hallName?: string;
  email?: string;
  storeDescription?: string;
}

const PREVIEW_FOOD_IMAGE =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80';
const PREVIEW_FASHION_IMAGE =
  'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=400&q=80';

export function LiveStorefrontPreviewCard({
  storeName,
  storefrontSlug,
  hallName,
  email,
  storeDescription,
}: LiveStorefrontPreviewCardProps) {
  const displayName = storeName.trim() || 'Your Store Name';
  const displaySlug = storefrontSlug.trim() || 'your-store';
  const displayHall = hallName?.trim() || PILOT_HALL.name;
  const ugVerified = isUgStudentEmail(email);
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="rounded-2xl bg-white/95 backdrop-blur-md text-[#141413] p-4 border border-white/70 shadow-glass space-y-3">
      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#8A847A]">
        <span>Live Storefront Preview</span>
        <span className="inline-flex items-center gap-1 text-[#0F7A5A]">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Open Now
        </span>
      </div>

      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-xl bg-[#141413] text-white flex items-center justify-center font-display font-bold text-base shrink-0 shadow-2xs">
          {initial}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="font-display text-sm font-bold text-[#141413] truncate">
              {displayName}
            </p>
            {ugVerified && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#001F3F] bg-[#001F3F]/10 px-1.5 py-0.5 rounded-full">
                <GraduationCap className="w-2.5 h-2.5" />
                UG Verified
              </span>
            )}
          </div>
          <p className="text-[11px] font-mono text-[#57534E] truncate">
            /store/{displaySlug}
          </p>
          <p className="inline-flex items-center gap-1 text-[11px] text-[#57534E] truncate">
            <MapPin className="w-3 h-3 text-[#0F7A5A] shrink-0" />
            <span className="truncate">{displayHall}</span>
          </p>
          {storeDescription?.trim() && (
            <p className="text-[11px] text-[#57534E] line-clamp-1">
              {storeDescription.trim()}
            </p>
          )}
        </div>
      </div>

      {/* 2-Photo Mini Product Strip */}
      <div className="grid grid-cols-2 gap-2 pt-1">
        <div className="relative h-16 rounded-xl overflow-hidden bg-[#EAE6DD]">
          <Image
            src={PREVIEW_FOOD_IMAGE}
            alt="Sample campus meal listing"
            fill
            sizes="160px"
            className="object-cover"
          />
          <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-white/90 text-[#141413] tabular-nums">
            GH₵35.00
          </span>
        </div>
        <div className="relative h-16 rounded-xl overflow-hidden bg-[#EAE6DD]">
          <Image
            src={PREVIEW_FASHION_IMAGE}
            alt="Sample campus thrift listing"
            fill
            sizes="160px"
            className="object-cover"
          />
          <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-white/90 text-[#141413] tabular-nums">
            GH₵120.00
          </span>
        </div>
      </div>
    </div>
  );
}
