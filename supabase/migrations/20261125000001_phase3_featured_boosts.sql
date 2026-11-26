-- Phase 3 Launch-Readiness:
-- Sponsored featured boosts for listings and storefronts

ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS featured_until TIMESTAMPTZ;

ALTER TABLE public.seller_profiles
  ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS featured_until TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_listings_featured
  ON public.listings (is_featured, featured_until)
  WHERE is_featured = TRUE;

CREATE INDEX IF NOT EXISTS idx_seller_profiles_featured
  ON public.seller_profiles (is_featured, featured_until)
  WHERE is_featured = TRUE;
