import React from 'react';
import { GraduationCap, MapPin, Clock, CheckCircle2 } from 'lucide-react';
import { STORE_STATUS_META } from '@/lib/constants';
import type { StoreOperatingStatus } from '@/types/database.types';

interface StoreStatusPillProps {
  status?: StoreOperatingStatus;
  note?: string | null;
  compact?: boolean;
}

export function StoreStatusPill({
  status = 'OPEN_NOW',
  note,
  compact = false,
}: StoreStatusPillProps) {
  const meta = STORE_STATUS_META[status] ?? STORE_STATUS_META.OPEN_NOW;

  const styles =
    status === 'OPEN_NOW'
      ? {
          badge: 'bg-emerald-50 dark:bg-emerald-400/10 text-emerald-800 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-400/25',
          dot: 'bg-emerald-500 animate-pulse',
        }
      : status === 'PRE_ORDER'
        ? {
            badge: 'bg-amber-50 dark:bg-amber-400/10 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-400/25',
            dot: 'bg-amber-500',
          }
        : {
            badge: 'bg-surface-muted text-ink-muted border-line/80',
            dot: 'bg-neutral-400',
          };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${styles.badge} ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-[11px]'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${styles.dot}`} />
      <span>{compact ? meta.shortLabel : meta.label}</span>
      {!compact && note && (
        <span className="font-normal opacity-80 truncate max-w-[180px] sm:max-w-[260px]">
          &middot; {note}
        </span>
      )}
    </span>
  );
}

const UG_TITLE = 'UG Student Verified: this seller confirmed a University of Ghana student email (@st.ug.edu.gh)';

/**
 * Compact 🎓 mark for tight spots (feed cards, the storefront strip). Same
 * colours as the full badge, so buyers learn one sign.
 */
export function UgVerifiedMark({ size = 'sm' }: { size?: 'sm' | 'md' }) {
  const box = size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  const icon = size === 'md' ? 'w-3 h-3' : 'w-2.5 h-2.5';
  return (
    <span
      className={`inline-flex ${box} shrink-0 items-center justify-center rounded-full bg-ug-navy text-white dark:bg-sky-300 dark:text-ug-navy`}
      title={UG_TITLE}
      aria-label="UG Student Verified"
      role="img"
    >
      <GraduationCap className={icon} aria-hidden />
    </span>
  );
}

interface UgVerifiedBadgeProps {
  ugStudentVerified?: boolean;
  hallApproved?: boolean;
  compact?: boolean;
}

export function UgVerifiedBadge({
  ugStudentVerified = false,
  hallApproved = true,
  compact = false,
}: UgVerifiedBadgeProps) {
  if (ugStudentVerified) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full font-semibold text-white bg-ug-navy dark:bg-sky-300 dark:text-ug-navy shadow-2xs ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-[11px]'
        }`}
        title={UG_TITLE}
      >
        <GraduationCap className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        <span>UG Student Verified</span>
      </span>
    );
  }

  if (hallApproved) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-400/10 border border-emerald-200/70 dark:border-emerald-400/25 ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-[11px]'
        }`}
      >
        <CheckCircle2 className={compact ? 'w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400' : 'w-3 h-3 text-emerald-600 dark:text-emerald-400'} />
        <span>Hall Verified</span>
      </span>
    );
  }

  return null;
}

interface PickupSpotBadgeProps {
  pickupSpot?: string | null;
  className?: string;
}

export function PickupSpotBadge({ pickupSpot, className = '' }: PickupSpotBadgeProps) {
  if (!pickupSpot) return null;

  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted bg-surface-muted/90 border border-line/70 px-2.5 py-0.5 rounded-full ${className}`}
    >
      <MapPin className="w-3 h-3 text-ug-navy dark:text-sky-300 shrink-0" />
      <span className="truncate">{pickupSpot}</span>
    </span>
  );
}

interface OperatingNoteInlineProps {
  note?: string | null;
}

export function OperatingNoteInline({ note }: OperatingNoteInlineProps) {
  if (!note) return null;

  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-ink-subtle font-normal">
      <Clock className="w-3 h-3 text-ink-subtle shrink-0" />
      <span>{note}</span>
    </span>
  );
}
