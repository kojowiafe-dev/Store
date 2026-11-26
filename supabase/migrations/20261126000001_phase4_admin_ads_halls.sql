-- Phase 4 Admin Operations:
-- 1. Optional start timestamp on direct featured flags
-- 2. Tracked Ad Campaigns & Payments table with automated start/end & revert support

ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS featured_starts_at TIMESTAMPTZ;

ALTER TABLE public.seller_profiles
  ADD COLUMN IF NOT EXISTS featured_starts_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS public.ad_campaigns (
  id                UUID          NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  package_id        TEXT          NOT NULL,
  package_name      TEXT          NOT NULL,
  target_type       TEXT          NOT NULL CHECK (target_type IN ('storefront', 'listing', 'hall_banner')),
  seller_id         UUID          NOT NULL REFERENCES public.seller_profiles(id) ON DELETE CASCADE,
  listing_id        UUID          NULL REFERENCES public.listings(id) ON DELETE SET NULL,
  hall_id           UUID          NULL REFERENCES public.halls(id) ON DELETE SET NULL,
  amount_ghs        NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (amount_ghs >= 0),
  payment_method    TEXT          NOT NULL DEFAULT 'MoMo',
  payment_reference TEXT          NULL,
  status            TEXT          NOT NULL DEFAULT 'active' CHECK (status IN ('scheduled', 'active', 'expired', 'reverted')),
  starts_at         TIMESTAMPTZ   NOT NULL DEFAULT now(),
  ends_at           TIMESTAMPTZ   NOT NULL,
  reverted_at       TIMESTAMPTZ   NULL,
  revert_reason     TEXT          NULL,
  notes             TEXT          NULL,
  created_by        UUID          NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ   NOT NULL DEFAULT now(),

  CONSTRAINT ad_campaigns_ends_after_starts CHECK (ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS idx_ad_campaigns_status_dates
  ON public.ad_campaigns (status, starts_at, ends_at);

CREATE INDEX IF NOT EXISTS idx_ad_campaigns_seller_id
  ON public.ad_campaigns (seller_id);

CREATE INDEX IF NOT EXISTS idx_ad_campaigns_listing_id
  ON public.ad_campaigns (listing_id)
  WHERE listing_id IS NOT NULL;

ALTER TABLE public.ad_campaigns ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'ad_campaigns'
      AND policyname = 'Admins can manage ad campaigns'
  ) THEN
    CREATE POLICY "Admins can manage ad campaigns"
      ON public.ad_campaigns
      FOR ALL
      USING (
        EXISTS (
          SELECT 1 FROM public.profiles p
          WHERE p.id = auth.uid() AND p.is_admin = TRUE
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.profiles p
          WHERE p.id = auth.uid() AND p.is_admin = TRUE
        )
      );
  END IF;
END $$;
