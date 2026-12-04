'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  KeyRound,
  Link2,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
  Store,
  Trash2,
  User,
} from 'lucide-react';
import { changeSellerPassword, updateSellerProfile } from '@/actions/seller.actions';
import { PasswordRules } from '@/components/auth/PasswordRules';
import { uploadSellerImage } from '@/actions/storage.actions';
import {
  PILOT_HALL,
  PRESET_PICKUP_SPOTS,
  STORE_STATUS_META,
} from '@/lib/constants';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useToast } from '@/components/ui/Toast';
import type { StoreOperatingStatus } from '@/types/database.types';

export interface SellerHallOption {
  id: string;
  name: string;
  slug: string;
}

interface SellerProfileFormProps {
  initialStoreName: string;
  initialStorefrontSlug: string;
  initialHallId: string;
  initialDescription: string;
  initialStorefrontImageUrl: string;
  initialStatus: StoreOperatingStatus;
  initialOperatingNote: string;
  initialPickupSpot: string;
  initialDisplayName: string;
  initialWhatsappNumber: string;
  initialBio: string;
  initialAvatarUrl: string;
  userEmail?: string;
  isUgVerified: boolean;
  isApproved: boolean;
  halls: SellerHallOption[];
}

type SettingsTab = 'storefront' | 'profile' | 'security';

const STATUS_OPTIONS: StoreOperatingStatus[] = ['OPEN_NOW', 'PRE_ORDER', 'CLOSED'];

function sanitizeSlugInput(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function SellerProfileForm({
  initialStoreName,
  initialStorefrontSlug,
  initialHallId,
  initialDescription,
  initialStorefrontImageUrl,
  initialStatus,
  initialOperatingNote,
  initialPickupSpot,
  initialDisplayName,
  initialWhatsappNumber,
  initialBio,
  initialAvatarUrl,
  userEmail,
  isUgVerified,
  isApproved,
  halls,
}: SellerProfileFormProps) {
  const router = useRouter();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<SettingsTab>('storefront');

  // Storefront state
  const [storeName, setStoreName] = useState(initialStoreName);
  const [storefrontSlug, setStorefrontSlug] = useState(initialStorefrontSlug);
  const [hallId, setHallId] = useState(initialHallId || halls[0]?.id || PILOT_HALL.id);
  const [description, setDescription] = useState(initialDescription);
  const [storefrontImageUrl, setStorefrontImageUrl] = useState(initialStorefrontImageUrl);
  const [storeStatus, setStoreStatus] = useState<StoreOperatingStatus>(initialStatus);
  const [operatingNote, setOperatingNote] = useState(initialOperatingNote);
  const [pickupSpot, setPickupSpot] = useState(initialPickupSpot);

  // Personal profile state
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [whatsappNumber, setWhatsappNumber] = useState(initialWhatsappNumber);
  const [bio, setBio] = useState(initialBio);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);

  // Password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Async & feedback state
  const [isSaving, startSaveTransition] = useTransition();
  const [isPasswordPending, startPasswordTransition] = useTransition();
  const [uploadingKind, setUploadingKind] = useState<'storefront' | 'avatar' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [savedSlug, setSavedSlug] = useState(initialStorefrontSlug);

  const selectedHallName =
    halls.find((h) => h.id === hallId)?.name ?? halls[0]?.name ?? PILOT_HALL.name;

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
    kind: 'storefront' | 'avatar'
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadingKind(kind);
    setErrorMessage(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('kind', kind);

      const res = await uploadSellerImage(formData);
      if (!res.success) {
        toast.error(res.error);
        setErrorMessage(res.error);
        return;
      }

      if (kind === 'storefront') {
        setStorefrontImageUrl(res.data.url);
      } else {
        setAvatarUrl(res.data.url);
      }
      toast.success('Photo uploaded! Click Save Changes to apply it to your storefront.');
    } finally {
      setUploadingKind(null);
    }
  };

  const handleSaveChanges = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    startSaveTransition(async () => {
      const result = await updateSellerProfile({
        store_name: storeName,
        storefront_slug: storefrontSlug,
        hall_id: hallId,
        store_description: description.trim() || null,
        storefront_image_url: storefrontImageUrl || null,
        store_status: storeStatus,
        operating_hours_note: operatingNote.trim() || null,
        primary_pickup_spot: pickupSpot.trim() || null,
        display_name: displayName,
        whatsapp_number: whatsappNumber,
        bio: bio.trim() || null,
        avatar_url: avatarUrl || null,
      });

      if (!result.success) {
        setErrorMessage(result.error);
        toast.error(result.error);
        return;
      }

      setSavedSlug(result.data.storefront_slug);
      setStorefrontSlug(result.data.storefront_slug);
      setSuccessMessage('Storefront and seller profile saved.');
      toast.success('Storefront & profile updated!');
      router.refresh();
    });
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    startPasswordTransition(async () => {
      const res = await changeSellerPassword({
        newPassword,
        confirmPassword,
      });

      if (!res.success) {
        setErrorMessage(res.error);
        toast.error(res.error);
        return;
      }

      setNewPassword('');
      setConfirmPassword('');
      setSuccessMessage('Your account password has been updated.');
      toast.success('Password updated successfully!');
    });
  };

  const statusDotClass =
    storeStatus === 'OPEN_NOW'
      ? 'bg-emerald-500'
      : storeStatus === 'PRE_ORDER'
        ? 'bg-amber-500'
        : 'bg-ink-subtle';

  const tabs: Array<{
    key: SettingsTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: 'storefront', label: 'Storefront', icon: Store },
    { key: 'profile', label: 'Personal Profile', icon: User },
    { key: 'security', label: 'Password', icon: Lock },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start min-w-0">
      {/* Left 8 Cols: Tabbed Settings Editor */}
      <div className="lg:col-span-8 min-w-0 space-y-5">
        {/* Section Tabs */}
        <div className="w-full max-w-full overflow-x-auto no-scrollbar">
          <div className="inline-flex items-center gap-1 bg-surface border border-line rounded-2xl p-1 text-xs shadow-2xs min-w-max">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.key);
                    setErrorMessage(null);
                    setSuccessMessage(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-ink text-on-ink font-semibold'
                      : 'text-ink-muted hover:text-ink hover:bg-canvas font-medium'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-400/10 border border-rose-200/80 dark:border-rose-400/25 flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-400/10 border border-emerald-200/80 dark:border-emerald-400/25 flex items-center gap-2.5 text-xs text-accent">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {activeTab !== 'security' ? (
          <form onSubmit={handleSaveChanges} className="surface-card p-5 sm:p-7 space-y-6">
            {activeTab === 'storefront' && (
              <>
                {/* Storefront Photo Uploader */}
                <div className="space-y-3 pb-5 border-b border-line">
                  <label className="block text-xs font-semibold text-ink">
                    Storefront Logo / Cover Photo
                  </label>
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="relative w-20 h-20 rounded-2xl bg-ink text-on-ink flex items-center justify-center overflow-hidden border border-line shrink-0">
                      {storefrontImageUrl ? (
                        <Image
                          src={storefrontImageUrl}
                          alt={storeName || 'Storefront image'}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      ) : (
                        <span className="font-display text-2xl font-bold">
                          {storeName.trim().charAt(0).toUpperCase() || 'S'}
                        </span>
                      )}
                    </div>

                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-ink cursor-pointer transition-colors">
                          <Camera className="w-3.5 h-3.5 text-accent" />
                          <span>
                            {uploadingKind === 'storefront'
                              ? 'Uploading...'
                              : storefrontImageUrl
                                ? 'Change Photo'
                                : 'Upload Store Photo'}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={uploadingKind === 'storefront'}
                            onChange={(e) => handleImageUpload(e, 'storefront')}
                            className="sr-only"
                          />
                        </label>

                        {storefrontImageUrl && (
                          <button
                            type="button"
                            onClick={() => setStorefrontImageUrl('')}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-full text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-400/10 hover:bg-rose-100 dark:hover:bg-rose-400/15 border border-rose-200 dark:border-rose-400/25 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-ink-subtle">
                        JPG, PNG or WebP up to 2 MB. Shown on your storefront banner &amp; hall strip.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Store Name + Slug + Campus Hall */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                      Store Name
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={60}
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="e.g. Ama's Kitchen"
                      className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink focus:ring-4 focus:ring-ink/5 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                      Campus Hall / Hostel
                    </label>
                    <div className="relative flex items-center">
                      <Building2 className="absolute left-3.5 w-4 h-4 text-ink-subtle pointer-events-none" />
                      <select
                        value={hallId}
                        onChange={(e) => setHallId(e.target.value)}
                        className="w-full text-xs sm:text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink"
                      >
                        {halls.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                      Storefront URL Handle
                    </label>
                    <div className="flex items-center rounded-xl border border-line-strong bg-canvas/40 focus-within:bg-surface focus-within:border-ink overflow-hidden">
                      <span className="inline-flex items-center gap-1 pl-3.5 pr-1 text-xs font-mono text-ink-subtle shrink-0">
                        <Link2 className="w-3.5 h-3.5" />
                        /store/
                      </span>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={60}
                        value={storefrontSlug}
                        onChange={(e) => setStorefrontSlug(sanitizeSlugInput(e.target.value))}
                        placeholder="amas-kitchen"
                        className="w-full text-xs sm:text-sm py-2.5 pr-3.5 bg-transparent font-mono text-ink focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Live Status Selector */}
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">
                    Store Operating Status
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {STATUS_OPTIONS.map((option) => {
                      const active = storeStatus === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setStoreStatus(option)}
                          className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                            active
                              ? 'bg-ink text-on-ink border-ink shadow-2xs'
                              : 'bg-canvas/60 text-ink-muted border-line hover:text-ink'
                          }`}
                        >
                          {STORE_STATUS_META[option].label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Pickup Spot + Operating Hours Note */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="flex items-center gap-1 text-xs font-semibold text-ink mb-1.5">
                      <MapPin className="w-3.5 h-3.5 text-accent" />
                      <span>Primary Pickup Spot</span>
                    </label>
                    <select
                      value={pickupSpot}
                      onChange={(e) => setPickupSpot(e.target.value)}
                      className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink"
                    >
                      <option value="">Select pickup spot (optional)</option>
                      {PRESET_PICKUP_SPOTS.map((spot) => (
                        <option key={spot} value={spot}>
                          {spot}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="flex items-center gap-1 text-xs font-semibold text-ink mb-1.5">
                      <Clock className="w-3.5 h-3.5 text-ink-subtle" />
                      <span>Hours / Batch Note</span>
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={operatingNote}
                      onChange={(e) => setOperatingNote(e.target.value)}
                      placeholder="e.g. Cooking & available until 10:30 PM"
                      className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink"
                    />
                  </div>
                </div>

                {/* Store Bio */}
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">
                    Store Bio / Description
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe what you sell, room delivery info, or specialities..."
                    className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink resize-none"
                  />
                  <div className="flex justify-end text-[11px] text-ink-subtle mt-1">
                    {description.length} / 500
                  </div>
                </div>
              </>
            )}

            {activeTab === 'profile' && (
              <>
                {/* Personal Avatar Uploader */}
                <div className="space-y-3 pb-5 border-b border-line">
                  <label className="block text-xs font-semibold text-ink">
                    Seller Avatar Photo
                  </label>
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="relative w-16 h-16 rounded-full bg-canvas border border-line text-ink flex items-center justify-center overflow-hidden shrink-0">
                      {avatarUrl ? (
                        <Image
                          src={avatarUrl}
                          alt={displayName || 'Seller avatar'}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      ) : (
                        <User className="w-6 h-6 text-ink-subtle" />
                      )}
                    </div>

                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-ink cursor-pointer transition-colors">
                          <Camera className="w-3.5 h-3.5 text-accent" />
                          <span>
                            {uploadingKind === 'avatar'
                              ? 'Uploading...'
                              : avatarUrl
                                ? 'Change Avatar'
                                : 'Upload Avatar'}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={uploadingKind === 'avatar'}
                            onChange={(e) => handleImageUpload(e, 'avatar')}
                            className="sr-only"
                          />
                        </label>

                        {avatarUrl && (
                          <button
                            type="button"
                            onClick={() => setAvatarUrl('')}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-full text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-400/10 hover:bg-rose-100 dark:hover:bg-rose-400/15 border border-rose-200 dark:border-rose-400/25 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-ink-subtle">
                        Optional personal profile photo (JPG, PNG, WebP up to 2 MB).
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                      Your Display Name
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={60}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Ama Osei"
                      className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-1 text-xs font-semibold text-ink mb-1.5">
                      <Phone className="w-3.5 h-3.5 text-accent" />
                      <span>WhatsApp Order Number</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      placeholder="0501234567 or +233501234567"
                      className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink font-mono placeholder:font-sans"
                    />
                    <p className="text-[11px] text-ink-subtle mt-1">
                      All buyer &ldquo;Order on WhatsApp&rdquo; buttons open this number.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">
                    Personal Seller Bio
                  </label>
                  <textarea
                    rows={3}
                    maxLength={300}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="e.g. Level 300 student based in Block C, fast responses between lectures."
                    className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink resize-none"
                  />
                  <div className="flex justify-end text-[11px] text-ink-subtle mt-1">
                    {bio.length} / 300
                  </div>
                </div>

                {/* Signed-in Email & UG Verification Info */}
                <div className="p-4 rounded-2xl bg-canvas border border-line space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-ink-muted">
                      Account email:{' '}
                      <strong className="text-ink font-medium">
                        {userEmail ?? 'Signed-in account'}
                      </strong>
                    </span>
                    {isUgVerified && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent bg-emerald-50 dark:bg-emerald-400/10 px-2.5 py-0.5 rounded-full border border-emerald-200/80 dark:border-emerald-400/25">
                        <GraduationCap className="w-3.5 h-3.5" />
                        UG Verified
                      </span>
                    )}
                  </div>
                  {!isUgVerified && (
                    <p className="text-[11px] text-ink-subtle">
                      Register or sign in with an <span className="font-mono">@st.ug.edu.gh</span> email to earn the UG Student Verified trust badge.
                    </p>
                  )}
                </div>
              </>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line">
              <button
                type="button"
                onClick={() =>
                  setActiveTab(activeTab === 'storefront' ? 'profile' : 'storefront')
                }
                className="text-xs font-medium text-ink-muted hover:text-ink transition-colors cursor-pointer"
              >
                {activeTab === 'storefront'
                  ? 'Next: Edit Personal Profile →'
                  : '← Back to Storefront Details'}
              </button>

              <button
                type="submit"
                disabled={isSaving || uploadingKind !== null}
                className="btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                <span>{isSaving ? 'Saving Changes...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handlePasswordChange} className="surface-card p-5 sm:p-7 space-y-5">
            <div className="flex items-center gap-3 pb-3.5 border-b border-line">
              <div className="w-9 h-9 rounded-xl bg-ink text-on-ink flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4 text-emerald-300" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-ink">
                  Change Account Password
                </h2>
                <p className="text-xs text-ink-subtle">
                  Choose a strong password (minimum 8 characters) for signing in to Campus Store.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  New Password
                </label>
                <PasswordInput
                  id="new-password"
                  value={newPassword}
                  onChange={setNewPassword}
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Min. 8 characters"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Confirm New Password
                </label>
                <PasswordInput
                  id="confirm-password"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Repeat new password"
                />
              </div>
            </div>

            <PasswordRules password={newPassword} confirm={confirmPassword} />

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-line">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-subtle">
                <ShieldCheck className="w-3.5 h-3.5 text-accent" />
                Applies immediately to your login
              </span>

              <button
                type="submit"
                disabled={isPasswordPending}
                className="btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                <span>{isPasswordPending ? 'Updating...' : 'Update Password'}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Right 4 Cols: Sticky Live Storefront & Profile Preview */}
      <aside className="lg:col-span-4 min-w-0 lg:sticky lg:top-20 space-y-4">
        <div className="surface-card overflow-hidden">
          <div className="h-20 hero-mesh relative" />
          <div className="px-5 pb-5 space-y-4">
            <div className="-mt-8 flex items-end justify-between gap-2">
              <div className="relative w-16 h-16 rounded-2xl bg-ink text-on-ink flex items-center justify-center overflow-hidden shadow-card ring-4 ring-surface shrink-0">
                {storefrontImageUrl ? (
                  <Image
                    src={storefrontImageUrl}
                    alt={storeName || 'Storefront preview'}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <span className="font-display text-xl font-bold">
                    {storeName.trim().charAt(0).toUpperCase() || 'S'}
                  </span>
                )}
              </div>

              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-canvas border border-line text-ink">
                <span className={`w-2 h-2 rounded-full ${statusDotClass}`} />
                {STORE_STATUS_META[storeStatus].label}
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="font-display text-base font-bold text-ink truncate">
                  {storeName.trim() || 'Your Store Name'}
                </h3>
                {isApproved && <BadgeCheck className="w-4 h-4 text-accent shrink-0" />}
              </div>
              <p className="text-[11px] font-mono text-ink-subtle truncate">
                /store/{storefrontSlug || 'your-store'}
              </p>
              <p className="text-xs text-ink-muted leading-relaxed line-clamp-3 pt-1">
                {description.trim() ||
                  'Your storefront bio appears here to tell students what you offer.'}
              </p>
            </div>

            <div className="space-y-1.5 pt-3 border-t border-line text-xs text-ink-muted">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-accent shrink-0" />
                <span className="truncate">
                  {selectedHallName}
                  {pickupSpot ? ` · ${pickupSpot}` : ''}
                </span>
              </div>
              {operatingNote.trim() && (
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
                  <span className="truncate">{operatingNote}</span>
                </div>
              )}
            </div>

            {/* Seller Owner Mini Strip */}
            <div className="p-3 rounded-2xl bg-canvas border border-line flex items-center gap-3">
              <div className="relative w-9 h-9 rounded-full bg-surface border border-line flex items-center justify-center overflow-hidden shrink-0">
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt={displayName || 'Seller avatar'}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <User className="w-4 h-4 text-ink-subtle" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink truncate">
                  {displayName.trim() || 'Student Seller'}
                </p>
                <p className="text-[11px] font-mono text-accent truncate">
                  {whatsappNumber.trim() || '+233...'}
                </p>
              </div>
            </div>

            <Link
              href={`/store/${savedSlug}`}
              target="_blank"
              className="btn-secondary w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full text-xs font-semibold text-ink transition-colors"
            >
              <span>View Public Storefront</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
