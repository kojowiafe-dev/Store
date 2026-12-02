-- Phase 9: indexes that match the queries the app actually runs.

-- 1. Marketplace search uses `title ILIKE '%term%' OR description ILIKE '%term%'`
--    (listing.repository.ts). B-tree and the unused search_vector GIN index can't
--    serve a leading-wildcard ILIKE; trigram GIN indexes can.
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

CREATE INDEX IF NOT EXISTS idx_listings_title_trgm
  ON public.listings USING GIN (title extensions.gin_trgm_ops)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_listings_description_trgm
  ON public.listings USING GIN (description extensions.gin_trgm_ops)
  WHERE deleted_at IS NULL;

-- 2. The default feed (homepage, "all" categories) orders featured listings first,
--    then newest. idx_listings_marketplace_discovery leads with category_id, so it
--    doesn't help when no category is selected.
CREATE INDEX IF NOT EXISTS idx_listings_feed_recent
  ON public.listings (is_featured DESC, created_at DESC)
  WHERE deleted_at IS NULL AND availability_status IN ('AVAILABLE', 'NEEDS_CONFIRMATION');

-- 3. Drop indexes that duplicate the ones their UNIQUE constraints already create.
--    They cost a write on every insert/update and are never chosen by the planner.
DROP INDEX IF EXISTS public.idx_listings_slug;
DROP INDEX IF EXISTS public.idx_seller_profiles_slug;
DROP INDEX IF EXISTS public.idx_seller_profiles_user_id;
