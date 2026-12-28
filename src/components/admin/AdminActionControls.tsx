'use client';

import React, { useState, useTransition } from 'react';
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
  removeFeaturedListing,
  removeFeaturedStorefront,
  toggleSellerUgVerified,
} from '@/actions/admin.actions';
import { logoutAdminAccount } from '@/actions/auth.actions';
import { downloadCsvFile, toCsvString } from '@/lib/csv-export';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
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
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium text-ink-muted bg-canvas hover:bg-rose-50 dark:hover:bg-rose-400/10 hover:text-rose-700 dark:hover:text-rose-300 border border-line hover:border-rose-200 dark:hover:border-rose-400/25 transition-colors disabled:opacity-50 cursor-pointer ${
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
        `Sweep done: ${res.data.adsActivatedCount} ads started, ${res.data.adsExpiredCount} ads ended, ${res.data.needsConfirmationCount} items flagged, ${res.data.expiredCount} expired${purgeMsg}.`
      );
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleRun}
      title="Updates listing statuses, starts and ends ads, and purges deleted stores now instead of waiting for the nightly run"
      className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-ink transition-colors disabled:opacity-50 cursor-pointer shrink-0"
    >
      <RefreshCw className={`w-3.5 h-3.5 ${isPending ? 'animate-spin' : ''}`} />
      <span>{isPending ? 'Running…' : 'Run nightly sweep now'}</span>
    </button>
  );
}

interface RemoveFeatureButtonProps {
  targetType: 'listing' | 'storefront';
  targetId: string;
}

/**
 * Ends a featured boost early. Boosts are only *started* from the Ads &
 * revenue page, so every one has a payment record behind it.
 */
export function RemoveFeatureButton({ targetType, targetId }: RemoveFeatureButtonProps) {
  const toast = useToast();
  const [isOpen, setIsOpen] = useState(false);

  const handleRemove = async () => {
    const res =
      targetType === 'listing'
        ? await removeFeaturedListing(targetId)
        : await removeFeaturedStorefront(targetId);
    if (!res.success) return res.error;
    toast.success('Featured boost removed.');
    return null;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        title="This item is featured. Click to end the boost early."
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer shrink-0 bg-amber-50 dark:bg-amber-400/10 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-400/40 hover:bg-amber-100/80 dark:hover:bg-amber-400/15"
      >
        <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-400" />
        <span>Featured · Remove</span>
      </button>
      {isOpen && (
        <ConfirmDialog
          title="End this boost early?"
          icon={Sparkles}
          confirmLabel="Remove boost"
          pendingLabel="Removing…"
          onConfirm={handleRemove}
          onClose={() => setIsOpen(false)}
        >
          This {targetType === 'listing' ? 'listing' : 'store'} stops showing as featured right
          away.
        </ConfirmDialog>
      )}
    </>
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
      className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-ink-muted hover:text-ink transition-colors disabled:opacity-50 cursor-pointer"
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
          ? 'bg-surface text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-400/25 hover:bg-amber-50 dark:hover:bg-amber-400/10'
          : 'btn-green border-transparent'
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
          ? 'bg-emerald-50 dark:bg-emerald-400/10 text-accent border-emerald-200 dark:border-emerald-400/25 hover:bg-emerald-100/80 dark:hover:bg-emerald-400/15'
          : 'bg-surface text-ink-muted border-line hover:text-ink hover:bg-canvas'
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
      toast.success('Listing restored. It’s live again with a fresh timer.');
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleRestore}
      className="btn-green inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer shrink-0"
    >
      <RotateCcw className="w-3.5 h-3.5" />
      <span>{isPending ? 'Restoring...' : 'Restore'}</span>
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
  const [isOpen, setIsOpen] = useState(false);

  const handleDelete = async () => {
    const res = await deleteSellerStorefront(sellerId);
    if (!res.success) return res.error;
    toast.info(
      `"${res.data.deletedStoreName}" moved to Deleted Storefronts (restorable for 10 days).`
    );
    return null;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-400/10 hover:bg-rose-600 hover:text-white border border-rose-200 dark:border-rose-400/25 transition-colors cursor-pointer shrink-0"
      >
        <Trash2 className="w-3.5 h-3.5" />
        <span>Delete Store</span>
      </button>
      {isOpen && (
        <ConfirmDialog
          title="Delete this store?"
          confirmLabel="Delete store"
          pendingLabel="Moving…"
          onConfirm={handleDelete}
          onClose={() => setIsOpen(false)}
        >
          <strong className="font-semibold text-ink">{storeName}</strong> and its listings will
          be hidden right away. You can restore it from Deleted Storefronts for 10 days; after
          that it’s gone for good.
        </ConfirmDialog>
      )}
    </>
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
      className="btn-green inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer shrink-0"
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
  const [isOpen, setIsOpen] = useState(false);

  const [typedName, setTypedName] = useState('');

  const handlePurge = async () => {
    const res = await purgeSellerStorefrontNow(sellerId);
    if (!res.success) return res.error;
    toast.info(`Storefront "${res.data.purgedStoreName}" permanently erased.`);
    return null;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setTypedName('');
          setIsOpen(true);
        }}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-700 dark:text-rose-300 bg-surface hover:bg-rose-600 hover:text-white border border-rose-200 dark:border-rose-400/25 transition-colors cursor-pointer shrink-0"
      >
        <Trash2 className="w-3.5 h-3.5" />
        <span>Purge Now</span>
      </button>
      {isOpen && (
        <ConfirmDialog
          title="Erase this store forever?"
          confirmLabel="Erase forever"
          pendingLabel="Erasing…"
          confirmDisabled={typedName.trim() !== storeName.trim()}
          onConfirm={handlePurge}
          onClose={() => setIsOpen(false)}
          field={
            <label className="block text-sm text-ink">
              Type the store name to confirm
              <input
                data-autofocus
                type="text"
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
                placeholder={storeName}
                autoComplete="off"
                className="mt-1.5 w-full rounded-xl border border-line-strong bg-canvas/40 px-3.5 py-2.5 text-sm focus:border-ink focus:outline-none"
              />
            </label>
          }
        >
          <strong className="font-semibold text-ink">{storeName}</strong>, all its listings and its
          ad history will be erased now, before the 10 days are up. This can’t be undone.
        </ConfirmDialog>
      )}
    </>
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
      className="text-xs font-medium px-3 py-1.5 rounded-xl border border-line-strong bg-surface hover:border-ink/40 text-ink focus:outline-none focus:border-ink disabled:opacity-50 cursor-pointer w-full sm:w-auto sm:min-w-[180px] sm:max-w-[220px]"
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
  const [isOpen, setIsOpen] = useState(false);

  const handleDelete = async () => {
    const res = await permanentlyDeleteListing(listingId);
    if (!res.success) return res.error;
    toast.info(`Deleted "${res.data.deletedTitle}".`);
    return null;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-400/10 hover:bg-rose-600 hover:text-white border border-rose-200 dark:border-rose-400/25 transition-colors cursor-pointer shrink-0"
      >
        <Trash2 className="w-3 h-3" />
        <span>Delete Forever</span>
      </button>
      {isOpen && (
        <ConfirmDialog
          title="Delete this listing forever?"
          confirmLabel="Delete forever"
          pendingLabel="Deleting…"
          onConfirm={handleDelete}
          onClose={() => setIsOpen(false)}
        >
          <strong className="font-semibold text-ink">{title}</strong> will be erased from the
          database. This can’t be undone, and it can’t be restored.
        </ConfirmDialog>
      )}
    </>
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
      className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-ink transition-colors cursor-pointer shrink-0"
    >
      <Download className="w-3.5 h-3.5 text-accent" />
      <span>{label}</span>
    </button>
  );
}
