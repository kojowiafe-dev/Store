'use client';

import React, { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Download,
  GraduationCap,
  LogOut,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  deleteSellerStorefront,
  dismissReport,
  permanentlyDeleteListing,
  purgeSellerStorefrontNow,
  reassignSellerHall,
  restoreListing,
  restoreSellerStorefront,
  runAdminExpirySweep,
  setSellerApprovalStatus,
  toggleFeaturedListing,
  toggleFeaturedStorefront,
  toggleSellerUgVerified,
} from '@/actions/admin.actions';
import { logoutAdminAccount } from '@/actions/auth.actions';
import { downloadCsvFile, toCsvString } from '@/lib/csv-export';
import { useToast } from '@/components/ui/Toast';

export function AdminSignOutButton({ fullWidth = false }: { fullWidth?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const handleSignOut = () => {
    startTransition(async () => {
      const res = await logoutAdminAccount();
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.info('Signed out of Admin Console.');
      router.push(res.data.redirectTo);
      router.refresh();
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleSignOut}
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium text-[#57534E] bg-[#F6F4EF] hover:bg-rose-50 hover:text-rose-700 border border-[#E7E3DA] hover:border-rose-200 transition-colors disabled:opacity-50 cursor-pointer ${
        fullWidth ? 'w-full' : 'shrink-0'
      }`}
    >
      <LogOut className="w-3.5 h-3.5" />
      <span>{isPending ? 'Signing out...' : 'Sign Out'}</span>
    </button>
  );
}

export function RunExpirySweepButton() {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const handleRun = () => {
    startTransition(async () => {
      const res = await runAdminExpirySweep();
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      const purgeMsg =
        res.data.purgedStorefrontsCount > 0
          ? `, ${res.data.purgedStorefrontsCount} trash stores purged`
          : '';
      toast.success(
        `Automation sweep done: ${res.data.adsActivatedCount} ads started, ${res.data.adsExpiredCount} ads ended, ${res.data.needsConfirmationCount} items flagged, ${res.data.expiredCount} expired${purgeMsg}.`
      );
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleRun}
      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#141413] hover:bg-[#2A2926] text-white transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-xs disabled:opacity-50 cursor-pointer shrink-0"
    >
      <RefreshCw className={`w-3.5 h-3.5 ${isPending ? 'animate-spin' : ''}`} />
      <span>{isPending ? 'Running Sweep...' : 'Run Automation Sweep'}</span>
    </button>
  );
}

interface FeatureToggleButtonProps {
  targetType: 'listing' | 'storefront';
  targetId: string;
  isFeatured: boolean;
  durationDays?: number;
}

export function FeatureToggleButton({
  targetType,
  targetId,
  isFeatured,
  durationDays,
}: FeatureToggleButtonProps) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();
  const days = durationDays ?? (targetType === 'listing' ? 3 : 7);

  const handleToggle = () => {
    startTransition(async () => {
      const nextFeatured = !isFeatured;
      const res =
        targetType === 'listing'
          ? await toggleFeaturedListing(targetId, nextFeatured, days)
          : await toggleFeaturedStorefront(targetId, nextFeatured, days);

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(
        nextFeatured
          ? `Featured boost activated for ${days} days.`
          : 'Featured boost removed.'
      );
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleToggle}
      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors disabled:opacity-50 cursor-pointer shrink-0 ${
        isFeatured
          ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100/80'
          : 'bg-[#F6F4EF] text-[#141413] border-[#E7E3DA] hover:bg-[#EFECE4]'
      }`}
    >
      <Sparkles className={`w-3 h-3 ${isFeatured ? 'text-amber-600' : 'text-[#8A847A]'}`} />
      <span>
        {isPending
          ? 'Saving...'
          : isFeatured
            ? 'Featured (Remove)'
            : `Boost (${days}d)`}
      </span>
    </button>
  );
}

export function DismissReportButton({ reportId }: { reportId: string }) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const handleDismiss = () => {
    startTransition(async () => {
      const res = await dismissReport(reportId);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.info('Report dismissed.');
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleDismiss}
      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-[#57534E] bg-[#F6F4EF] border border-[#E7E3DA] hover:bg-[#EFECE4] hover:text-[#141413] transition-colors disabled:opacity-50 cursor-pointer"
    >
      <XCircle className="w-3.5 h-3.5" />
      <span>{isPending ? 'Dismissing...' : 'Dismiss'}</span>
    </button>
  );
}

export function SellerApprovalToggleButton({
  sellerId,
  isApproved,
}: {
  sellerId: string;
  isApproved: boolean;
}) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const handleToggle = () => {
    startTransition(async () => {
      const nextApproved = !isApproved;
      const res = await setSellerApprovalStatus(sellerId, nextApproved);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(
        nextApproved
          ? 'Storefront re-approved and live.'
          : 'Storefront suspended from public feeds.'
      );
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleToggle}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors disabled:opacity-50 cursor-pointer shrink-0 ${
        isApproved
          ? 'bg-white text-amber-800 border-amber-200 hover:bg-amber-50'
          : 'bg-[#0F7A5A] text-white border-[#0F7A5A] hover:bg-[#0B6E52]'
      }`}
    >
      {isApproved ? (
        <ShieldAlert className="w-3.5 h-3.5" />
      ) : (
        <CheckCircle2 className="w-3.5 h-3.5" />
      )}
      <span>{isPending ? 'Updating...' : isApproved ? 'Suspend' : 'Re-approve'}</span>
    </button>
  );
}

export function UgVerifyToggleButton({
  sellerId,
  ugVerified,
}: {
  sellerId: string;
  ugVerified: boolean;
}) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const handleToggle = () => {
    startTransition(async () => {
      const nextVerified = !ugVerified;
      const res = await toggleSellerUgVerified(sellerId, nextVerified);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(
        nextVerified ? 'UG Student Verified badge enabled.' : 'UG Student Verified badge removed.'
      );
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleToggle}
      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors disabled:opacity-50 cursor-pointer shrink-0 ${
        ugVerified
          ? 'bg-emerald-50 text-[#0F7A5A] border-emerald-200 hover:bg-emerald-100/80'
          : 'bg-white text-[#57534E] border-[#E7E3DA] hover:text-[#141413] hover:bg-[#F6F4EF]'
      }`}
    >
      <GraduationCap className="w-3.5 h-3.5" />
      <span>{isPending ? 'Saving...' : ugVerified ? 'UG Verified ✓' : 'Verify UG'}</span>
    </button>
  );
}

export function RestoreListingButton({ listingId }: { listingId: string }) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const handleRestore = () => {
    startTransition(async () => {
      const res = await restoreListing(listingId);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success('Listing restored to Available.');
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleRestore}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-white bg-[#0F7A5A] hover:bg-[#0B6E52] transition-colors disabled:opacity-50 cursor-pointer shrink-0"
    >
      <RotateCcw className="w-3.5 h-3.5" />
      <span>{isPending ? 'Restoring...' : 'Restore Listing'}</span>
    </button>
  );
}

export function DeleteStoreButton({
  sellerId,
  storeName,
}: {
  sellerId: string;
  storeName: string;
}) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (
      !window.confirm(
        `Move "${storeName}" to Deleted Storefronts?\n\nThe store and its listings will be hidden right away and permanently deleted after 10 days unless restored.`
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res = await deleteSellerStorefront(sellerId);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.info(
        `"${res.data.deletedStoreName}" moved to Deleted Storefronts (restorable for 10 days).`
      );
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleDelete}
      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-600 hover:text-white border border-rose-200 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
    >
      <Trash2 className="w-3.5 h-3.5" />
      <span>{isPending ? 'Moving...' : 'Delete Store'}</span>
    </button>
  );
}

export function RestoreStoreButton({
  sellerId,
  storeName,
}: {
  sellerId: string;
  storeName: string;
}) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const handleRestore = () => {
    startTransition(async () => {
      const res = await restoreSellerStorefront(sellerId);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(`"${res.data.restoredStoreName || storeName}" has been restored.`);
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleRestore}
      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-white bg-[#0F7A5A] hover:bg-[#0B6E52] transition-colors disabled:opacity-50 cursor-pointer shrink-0"
    >
      <RotateCcw className="w-3.5 h-3.5" />
      <span>{isPending ? 'Restoring...' : 'Restore Storefront'}</span>
    </button>
  );
}

export function PurgeStoreNowButton({
  sellerId,
  storeName,
}: {
  sellerId: string;
  storeName: string;
}) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const handlePurge = () => {
    const confirmation = window.prompt(
      `PERMANENT PURGE: This immediately erases "${storeName}", all its listings, and its ad history before the 10-day window ends.\n\nType the exact store name "${storeName}" to confirm:`
    );
    if (confirmation === null) return;
    if (confirmation.trim() !== storeName.trim()) {
      toast.error('Store name did not match. Purge cancelled.');
      return;
    }

    startTransition(async () => {
      const res = await purgeSellerStorefrontNow(sellerId);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.info(`Storefront "${res.data.purgedStoreName}" permanently erased.`);
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handlePurge}
      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-700 bg-white hover:bg-rose-600 hover:text-white border border-rose-200 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
    >
      <Trash2 className="w-3.5 h-3.5" />
      <span>{isPending ? 'Purging...' : 'Purge Now'}</span>
    </button>
  );
}

export function ReassignHallSelect({
  sellerId,
  currentHallId,
  halls,
}: {
  sellerId: string;
  currentHallId: string;
  halls: Array<{ id: string; name: string }>;
}) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const handleChange = (nextHallId: string) => {
    if (!nextHallId || nextHallId === currentHallId) return;
    startTransition(async () => {
      const res = await reassignSellerHall(sellerId, nextHallId);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(`Moved store to ${res.data.hallName}.`);
    });
  };

  return (
    <select
      aria-label="Assign campus hall"
      disabled={isPending}
      value={currentHallId}
      onChange={(e) => handleChange(e.target.value)}
      className="text-xs font-medium px-3 py-1.5 rounded-xl border border-[#E2DDD3] bg-white hover:border-[#141413]/40 text-[#141413] focus:outline-none focus:border-[#141413] disabled:opacity-50 cursor-pointer w-full sm:w-auto sm:min-w-[180px] sm:max-w-[220px]"
    >
      {halls.map((h) => (
        <option key={h.id} value={h.id}>
          {h.name}
        </option>
      ))}
    </select>
  );
}

export function PermanentDeleteListingButton({
  listingId,
  title,
}: {
  listingId: string;
  title: string;
}) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (
      !window.confirm(
        `Permanently delete listing "${title}" from the database? This cannot be undone.`
      )
    ) {
      return;
    }
    startTransition(async () => {
      const res = await permanentlyDeleteListing(listingId);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.info(`Deleted "${res.data.deletedTitle}".`);
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleDelete}
      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-600 hover:text-white border border-rose-200 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
    >
      <Trash2 className="w-3 h-3" />
      <span>{isPending ? 'Deleting...' : 'Delete Forever'}</span>
    </button>
  );
}

export function ExportCsvButton({
  filename,
  headers,
  rows,
  label = 'Export CSV',
}: {
  filename: string;
  headers: string[];
  rows: Array<Array<string | number | boolean | null | undefined>>;
  label?: string;
}) {
  const toast = useToast();

  const handleExport = () => {
    const csv = toCsvString(headers, rows);
    downloadCsvFile(filename, csv);
    toast.success(`Exported ${rows.length} row(s) to ${filename}.`);
  };

  return (
    <button
      type="button"
      onClick={handleExport}
      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#F6F4EF] hover:bg-[#EFECE4] text-[#141413] border border-[#E7E3DA] transition-colors cursor-pointer shrink-0"
    >
      <Download className="w-3.5 h-3.5 text-[#0F7A5A]" />
      <span>{label}</span>
    </button>
  );
}
