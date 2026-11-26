'use client';

import React, { useState, useTransition } from 'react';
import {
  Building2,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  createHall,
  deleteHall,
  toggleHallActiveStatus,
} from '@/actions/admin.actions';
import { sanitizeHallSlug } from '@/lib/ad-lifecycle';
import { PILOT_HALL } from '@/lib/constants';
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

  const handleDelete = (hall: AdminHallRow) => {
    if (!window.confirm(`Delete "${hall.name}"? This only succeeds if no stores belong to it.`)) {
      return;
    }
    startTransition(async () => {
      const res = await deleteHall(hall.id);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.info(`Removed "${hall.name}".`);
    });
  };

  const existingNames = new Set(halls.map((h) => h.name.toLowerCase()));

  return (
    <div className="space-y-6">
      {/* Add Hall Form */}
      <section className="surface-card p-5 sm:p-7 space-y-5">
        <div className="flex items-center gap-3 pb-3.5 border-b border-[#E7E3DA]">
          <div className="w-10 h-10 rounded-2xl bg-[#141413] text-white flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#141413]">
              Campus Halls &amp; Hostels
            </h1>
            <p className="text-xs text-[#8A847A]">
              Expand Campus Store beyond {PILOT_HALL.name} as new University of Ghana halls launch.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateHall} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-[#141413] mb-1">
              Hall / Hostel Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Commonwealth Hall"
              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#141413] mb-1">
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
              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413] font-mono"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#141413] cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-[#E2DDD3] text-[#0F7A5A] focus:ring-[#0F7A5A]"
              />
              <span>Active now</span>
            </label>

            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white bg-[#141413] hover:bg-[#2A2926] transition-colors disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{isPending ? 'Adding...' : 'Add Hall'}</span>
            </button>
          </div>
        </form>

        {/* Quick UG Legon Presets */}
        <div className="space-y-2 pt-2 border-t border-[#E7E3DA]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8A847A]">
            Quick-Fill UG Legon Hall Presets
          </p>
          <div className="flex flex-wrap gap-1.5">
            {UG_HALL_PRESETS.filter((preset) => !existingNames.has(preset.toLowerCase())).map(
              (preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleQuickPreset(preset)}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-[#F6F4EF] hover:bg-[#EFECE4] text-[#141413] border border-[#E7E3DA] transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3 text-[#0F7A5A]" />
                  <span>{preset}</span>
                </button>
              )
            )}
          </div>
        </div>
      </section>

      {/* Existing Halls List */}
      <section className="surface-card p-5 sm:p-7 space-y-4">
        <div className="flex items-center justify-between pb-3.5 border-b border-[#E7E3DA]">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#141413]">
              Configured Halls ({halls.length})
            </h2>
            <p className="text-xs text-[#8A847A]">
              Pause upcoming halls before launch or track storefront adoption by hall.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#E7E3DA]">
          {halls.map((hall) => {
            const isPilot = hall.id === PILOT_HALL.id;
            return (
              <div
                key={hall.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-sm font-bold text-[#141413]">
                      {hall.name}
                    </h3>
                    {isPilot && (
                      <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[#141413] text-white">
                        Pilot Hall
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide px-2.5 py-0.5 rounded-full ${
                        hall.is_active
                          ? 'bg-emerald-50 text-[#0F7A5A]'
                          : 'bg-[#F6F4EF] text-[#57534E] border border-[#E7E3DA]'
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

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#8A847A]">
                    <span className="font-mono">/hall/{hall.slug}</span>
                    <span>&middot;</span>
                    <span>{hall.university_name}</span>
                    <span>&middot;</span>
                    <span className="text-[#141413] font-medium">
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
                        ? 'bg-[#F6F4EF] text-[#57534E] border-[#E7E3DA] hover:text-[#141413]'
                        : 'bg-[#0F7A5A] text-white border-[#0F7A5A] hover:bg-[#0B6E52]'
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
                      onClick={() => handleDelete(hall)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 transition-colors disabled:opacity-40 cursor-pointer"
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
    </div>
  );
}
