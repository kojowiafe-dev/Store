-- Phase 6 Storefront Soft-Delete & 10-Day Recovery Bin:
-- Storefronts deleted by a Super Admin are hidden for 10 days (restorable anytime)
-- and automatically purged after scheduled_purge_at elapses.

ALTER TABLE public.seller_profiles
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS scheduled_purge_at TIMESTAMPTZ NULL;

CREATE INDEX IF NOT EXISTS idx_seller_profiles_scheduled_purge
  ON public.seller_profiles (scheduled_purge_at)
  WHERE deleted_at IS NOT NULL;

ALTER POLICY "seller_profiles_public_read_approved"
  ON public.seller_profiles
  USING (is_approved = TRUE AND deleted_at IS NULL);
