'use client';

import React, { useState, useTransition } from 'react';
import {
  CheckCircle2,
  Clock,
  PauseCircle,
  PlayCircle,
  Plus,
  Save,
  
  Trash2
} from 'lucide-react';
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from '@/actions/admin.actions';
import { sanitizeHallSlug } from '@/lib/ad-lifecycle';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';

export interface AdminCategoryRow {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  sort_order: number;
  default_expiry_hours: number | null;
  default_confirm_lead_hours: number | null;
  is_active: boolean;
  listingsCount: number;
}

function CategoryRowEditor({ category }: { category: AdminCategoryRow }) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const [expiryHours, setExpiryHours] = useState(
    String(category.default_expiry_hours ?? 168)
  );
  const [leadHours, setLeadHours] = useState(
    String(category.default_confirm_lead_hours ?? 24)
  );
  const [sortOrder, setSortOrder] = useState(String(category.sort_order));
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const handleSaveTimers = () => {
    startTransition(async () => {
      const res = await updateCategory(category.id, {
        defaultExpiryHours: Number(expiryHours) || 168,
        defaultConfirmLeadHours: Number(leadHours) || 0,
        sortOrder: Number(sortOrder) || category.sort_order,
      });
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(`Updated timers for "${category.name}".`);
    });
  };

  const handleToggleActive = () => {
    startTransition(async () => {
      const res = await updateCategory(category.id, {
        isActive: !category.is_active,
      });
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(
        !category.is_active
          ? `"${category.name}" is now active.`
          : `"${category.name}" paused.`
      );
    });
  };

  const handleDelete = async () => {
    const res = await deleteCategory(category.id);
    if (!res.success) return res.error;
    toast.info(`Deleted category "${category.name}".`);
    return null;
  };

  return (
    <div className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-sm font-bold text-ink">
            {category.name}
          </h3>
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide px-2.5 py-0.5 rounded-full ${
              category.is_active
                ? 'bg-emerald-50 dark:bg-emerald-400/10 text-accent'
                : 'bg-canvas text-ink-muted border border-line'
            }`}
          >
            {category.is_active ? (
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
          <span className="font-mono">/categories/{category.slug}</span>
          <span>&middot;</span>
          <span className="text-ink font-medium">
            {category.listingsCount} listing{category.listingsCount === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {/* Inline Expiry + Lead Hours Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted bg-canvas border border-line rounded-full px-3 py-1">
          <Clock className="w-3 h-3 text-accent" />
          <span>Expire (h):</span>
          <input
            type="number"
            min="1"
            value={expiryHours}
            onChange={(e) => setExpiryHours(e.target.value)}
            className="w-14 bg-surface border border-line-strong rounded-md px-1.5 py-0.5 text-xs text-ink font-mono text-center"
          />
        </label>

        <label className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted bg-canvas border border-line rounded-full px-3 py-1">
          <span>Lead (h):</span>
          <input
            type="number"
            min="0"
            value={leadHours}
            onChange={(e) => setLeadHours(e.target.value)}
            className="w-12 bg-surface border border-line-strong rounded-md px-1.5 py-0.5 text-xs text-ink font-mono text-center"
          />
        </label>

        <label className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted bg-canvas border border-line rounded-full px-3 py-1">
          <span>Order:</span>
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="w-12 bg-surface border border-line-strong rounded-md px-1.5 py-0.5 text-xs text-ink font-mono text-center"
          />
        </label>

        <button
          type="button"
          disabled={isPending}
          onClick={handleSaveTimers}
          className="btn-primary inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
        >
          <Save className="w-3 h-3" />
          <span>Save</span>
        </button>

        <button
          type="button"
          disabled={isPending}
          onClick={handleToggleActive}
          className="btn-secondary inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-ink transition-colors disabled:opacity-50 cursor-pointer"
        >
          {category.is_active ? (
            <>
              <PauseCircle className="w-3.5 h-3.5 text-ink-subtle" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <PlayCircle className="w-3.5 h-3.5 text-accent" />
              <span>Activate</span>
            </>
          )}
        </button>

        <button
          type="button"
          disabled={isPending || category.listingsCount > 0}
          title={
            category.listingsCount > 0
              ? 'Cannot delete category with existing listings'
              : 'Delete category'
          }
          aria-label={`Delete ${category.name}`}
          onClick={() => setIsDeleteOpen(true)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-700 dark:text-rose-300 bg-surface border border-rose-200 dark:border-rose-400/25 hover:bg-rose-50 dark:hover:bg-rose-400/10 transition-colors disabled:opacity-40 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {isDeleteOpen && (
        <ConfirmDialog
          title="Delete this category?"
          confirmLabel="Delete category"
          pendingLabel="Deleting…"
          onConfirm={handleDelete}
          onClose={() => setIsDeleteOpen(false)}
        >
          <strong className="font-semibold text-ink">{category.name}</strong> will be removed. This
          only works if no listings use it.
        </ConfirmDialog>
      )}
    </div>
  );
}

export function AdminCategoriesManager({ categories }: { categories: AdminCategoryRow[] }) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [expiryHours, setExpiryHours] = useState('168');
  const [leadHours, setLeadHours] = useState('24');
  const [sortOrder, setSortOrder] = useState('70');

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched) {
      setSlug(sanitizeHallSlug(value));
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createCategory({
        name,
        slug,
        defaultExpiryHours: Number(expiryHours) || 168,
        defaultConfirmLeadHours: Number(leadHours) || 24,
        sortOrder: Number(sortOrder) || 70,
        isActive: true,
      });

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(`Created category "${name.trim()}".`);
      setName('');
      setSlug('');
      setSlugTouched(false);
    });
  };

  return (
    <div className="space-y-6">
      <section className="surface-card p-5 sm:p-7 space-y-5">
        <div className="flex items-center gap-3 pb-3.5 border-b border-line">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Categories &amp; Expiry Timers
            </h2>
            <p className="text-xs text-ink-subtle">
              Control homepage category pills and configure how fast listings require stock confirmation or expire.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Category Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Books & Study"
              className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink"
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
              placeholder="books-study"
              className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Expire After (hrs)
            </label>
            <input
              type="number"
              min="1"
              value={expiryHours}
              onChange={(e) => setExpiryHours(e.target.value)}
              className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Confirm Lead (hrs)
            </label>
            <input
              type="number"
              min="0"
              value={leadHours}
              onChange={(e) => setLeadHours(e.target.value)}
              className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="w-16">
              <label className="block text-xs font-semibold text-ink mb-1">
                Order
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full text-xs sm:text-sm px-2.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="btn-primary mt-5 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>
        </form>
      </section>

      <section className="surface-card p-5 sm:p-7 space-y-4">
        <div className="pb-3 border-b border-line">
          <h2 className="font-display text-base sm:text-lg font-bold text-ink">
            Configured Categories ({categories.length})
          </h2>
          <p className="text-xs text-ink-subtle">
            Adjust expiry hours (e.g. 12h for cooked meals, 168h for electronics) and save inline.
          </p>
        </div>

        <div className="divide-y divide-line">
          {categories.map((cat) => (
            <CategoryRowEditor key={cat.id} category={cat} />
          ))}
        </div>
      </section>
    </div>
  );
}
