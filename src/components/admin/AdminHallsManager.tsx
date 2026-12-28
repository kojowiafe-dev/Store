'use client';

import React, { useState, useTransition } from 'react';
import {
  
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2
} from 'lucide-react';
import {
  createHall,
  deleteHall,
  toggleHallActiveStatus,
} from '@/actions/admin.actions';
import { sanitizeHallSlug } from '@/lib/ad-lifecycle';
import { PILOT_HALL } from '@/lib/constants';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';

export interface AdminHallRow {
  id: string;
  name: string;
  slug: string;
  university_name: string;
  is_active: boolean;
  storefrontsCount: number;
  listingsCount: number;
}

const UG_HALL_PRESETS = [
  'Commonwealth Hall',
  'Volta Hall',
  'Legon Hall',
  'Mensah Sarbah Hall',
  'Akuafo Hall',
  'Pentagon (African Union Hall)',
  'Elizabeth Frances Sey Hall',
  'Hilla Limann Hall',
  'Alexander Kwapong Hall',
  'Evandy Hostel',
  'TF Hostel',
];

export function AdminHallsManager({ halls }: { halls: AdminHallRow[] }) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [hallToDelete, setHallToDelete] = useState<AdminHallRow | null>(null);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched) {
      setSlug(sanitizeHallSlug(value));
    }
  };

  const handleCreateHall = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createHall({ name, slug, isActive });
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(`Added campus hall "${name.trim()}".`);
      setName('');
      setSlug('');
      setSlugTouched(false);
      setIsActive(true);
    });
  };

  const handleQuickPreset = (presetName: string) => {
    setName(presetName);
    setSlug(sanitizeHallSlug(presetName));
    setSlugTouched(false);
  };

  const handleToggleActive = (hall: AdminHallRow) => {
    startTransition(async () => {
      const res = await toggleHallActiveStatus(hall.id, !hall.is_active);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(
        !hall.is_active ? `${hall.name} activated.` : `${hall.name} paused.`
      );
    });
  };

  const handleDelete = async (hall: AdminHallRow) => {
    const res = await deleteHall(hall.id);
    if (!res.success) return res.error;
    toast.info(`Removed "${hall.name}".`);
    return null;
  };

  const existingNames = new Set(halls.map((h) => h.name.toLowerCase()));

  return (
    <div className="space-y-6">
      {/* Add Hall Form */}
      <section className="surface-card p-5 sm:p-7 space-y-5">
        <div className="flex items-center gap-3 pb-3.5 border-b border-line">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Campus Halls &amp; Hostels
            </h2>
            <p className="text-xs text-ink-subtle">
              Expand Campus Store beyond {PILOT_HALL.name} as new University of Ghana halls launch.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateHall} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Hall / Hostel Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Commonwealth Hall"
              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              URL Slug
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(sanitizeHallSlug(e.target.value));
              }}
              placeholder="commonwealth-hall"
              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink font-mono"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-line-strong text-accent focus:ring-accent"
              />
              <span>Active now</span>
            </label>

            <button
              type="submit"
              disabled={isPending}
              className="btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{isPending ? 'Adding...' : 'Add Hall'}</span>
            </button>
          </div>
        </form>

        {/* Quick UG Legon Presets */}
        <div className="space-y-2 pt-2 border-t border-line">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
            Quick-Fill UG Legon Hall Presets
          </p>
          <div className="flex flex-wrap gap-1.5">
            {UG_HALL_PRESETS.filter((preset) => !existingNames.has(preset.toLowerCase())).map(
              (preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleQuickPreset(preset)}
                  className="btn-secondary inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium text-ink transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3 text-accent" />
                  <span>{preset}</span>
                </button>
              )
            )}
          </div>
        </div>
      </section>

      {/* Existing Halls List */}
      <section className="surface-card p-5 sm:p-7 space-y-4">
        <div className="flex items-center justify-between pb-3.5 border-b border-line">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-ink">
              Configured Halls ({halls.length})
            </h2>
            <p className="text-xs text-ink-subtle">
              Pause upcoming halls before launch or track storefront adoption by hall.
            </p>
          </div>
        </div>

        <div className="divide-y divide-line">
          {halls.map((hall) => {
            const isPilot = hall.id === PILOT_HALL.id;
            return (
              <div
                key={hall.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-sm font-bold text-ink">
                      {hall.name}
                    </h3>
                    {isPilot && (
                      <span className="btn-primary text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full">
                        Pilot Hall
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide px-2.5 py-0.5 rounded-full ${
                        hall.is_active
                          ? 'bg-emerald-50 dark:bg-emerald-400/10 text-accent'
                          : 'bg-canvas text-ink-muted border border-line'
                      }`}
                    >
                      {hall.is_active ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          Active
                        </>
                      ) : (
                        'Paused'
                      )}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                    <span className="font-mono">/hall/{hall.slug}</span>
                    <span>&middot;</span>
                    <span>{hall.university_name}</span>
                    <span>&middot;</span>
                    <span className="text-ink font-medium">
                      {hall.storefrontsCount} storefront{hall.storefrontsCount === 1 ? '' : 's'}
                    </span>
                    <span>&middot;</span>
                    <span>
                      {hall.listingsCount} active listing{hall.listingsCount === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleToggleActive(hall)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors disabled:opacity-50 cursor-pointer ${
                      hall.is_active
                        ? 'bg-canvas text-ink-muted border-line hover:text-ink'
                        : 'btn-green border-transparent'
                    }`}
                  >
                    {hall.is_active ? (
                      <>
                        <PauseCircle className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <PlayCircle className="w-3.5 h-3.5" />
                        <span>Activate</span>
                      </>
                    )}
                  </button>

                  {!isPilot && (
                    <button
                      type="button"
                      disabled={isPending || hall.storefrontsCount > 0}
                      title={
                        hall.storefrontsCount > 0
                          ? 'Cannot delete hall with registered storefronts'
                          : 'Delete hall'
                      }
                      onClick={() => setHallToDelete(hall)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-700 dark:text-rose-300 bg-surface border border-rose-200 dark:border-rose-400/25 hover:bg-rose-50 dark:hover:bg-rose-400/10 transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {hallToDelete && (
        <ConfirmDialog
          title="Delete this hall?"
          confirmLabel="Delete hall"
          pendingLabel="Deleting…"
          onConfirm={() => handleDelete(hallToDelete)}
          onClose={() => setHallToDelete(null)}
        >
          <strong className="font-semibold text-ink">{hallToDelete.name}</strong> will be removed.
          This only works if no stores belong to it.
        </ConfirmDialog>
      )}
    </div>
  );
}
