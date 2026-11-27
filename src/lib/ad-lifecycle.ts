import type { AdCampaignStatus } from '@/types/database.types';

export interface AdProgressInfo {
  percent: number;
  label: string;
  isExpiringSoon: boolean;
  effectiveStatus: AdCampaignStatus;
}

function formatDurationCompact(ms: number): string {
  const totalMinutes = Math.max(1, Math.floor(ms / 60_000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;

  if (days > 0) {
    return `${days}d ${hours}h`;
  }
  if (hours > 0) {
    return `${hours}h ${mins}m`;
  }
  return `${mins}m`;
}

export function computeAdProgress(
  startsAt: string,
  endsAt: string,
  status: AdCampaignStatus,
  nowMs = Date.now()
): AdProgressInfo {
  if (status === 'reverted') {
    return {
      percent: 0,
      label: 'Reverted by admin',
      isExpiringSoon: false,
      effectiveStatus: 'reverted',
    };
  }

  const startMs = Date.parse(startsAt);
  const endMs = Date.parse(endsAt);

  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return {
      percent: status === 'expired' ? 100 : 0,
      label: status === 'expired' ? 'Ended' : 'Active',
      isExpiringSoon: false,
      effectiveStatus: status,
    };
  }

  if (nowMs < startMs) {
    return {
      percent: 0,
      label: `Starts in ${formatDurationCompact(startMs - nowMs)}`,
      isExpiringSoon: false,
      effectiveStatus: 'scheduled',
    };
  }

  if (nowMs >= endMs || status === 'expired') {
    return {
      percent: 100,
      label: 'Ended',
      isExpiringSoon: false,
      effectiveStatus: 'expired',
    };
  }

  const totalMs = endMs - startMs;
  const elapsedMs = nowMs - startMs;
  const remainingMs = endMs - nowMs;
  const percent = Math.min(100, Math.max(4, Math.round((elapsedMs / totalMs) * 100)));
  const isExpiringSoon = remainingMs <= 24 * 60 * 60 * 1000;

  return {
    percent,
    label: `${formatDurationCompact(remainingMs)} left`,
    isExpiringSoon,
    effectiveStatus: 'active',
  };
}

export function formatAdminDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return '—';

  return new Intl.DateTimeFormat('en-GH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(parsed));
}

export function sanitizeHallSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export const STOREFRONT_TRASH_RETENTION_DAYS = 10;

export interface PurgeCountdownInfo {
  expired: boolean;
  label: string;
  daysRemaining: number;
}

export function computePurgeCountdown(
  scheduledPurgeAt?: string | null,
  nowMs = Date.now()
): PurgeCountdownInfo {
  if (!scheduledPurgeAt) {
    return {
      expired: false,
      label: `${STOREFRONT_TRASH_RETENTION_DAYS}d window`,
      daysRemaining: STOREFRONT_TRASH_RETENTION_DAYS,
    };
  }

  const purgeMs = Date.parse(scheduledPurgeAt);
  if (!Number.isFinite(purgeMs)) {
    return {
      expired: false,
      label: `${STOREFRONT_TRASH_RETENTION_DAYS}d window`,
      daysRemaining: STOREFRONT_TRASH_RETENTION_DAYS,
    };
  }

  const remainingMs = purgeMs - nowMs;
  if (remainingMs <= 0) {
    return {
      expired: true,
      label: 'Due for auto-purge',
      daysRemaining: 0,
    };
  }

  const daysRemaining = Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
  return {
    expired: false,
    label: `${formatDurationCompact(remainingMs)} left`,
    daysRemaining,
  };
}
