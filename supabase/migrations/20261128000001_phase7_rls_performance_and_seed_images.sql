-- Phase 7: Restore seed listing & storefront images, refresh expired seed items,
-- fix auth_rls_initplan RLS warnings with (SELECT auth.uid()), and index covering FKs.

-- 1. Seed listing images where missing on the 6 pilot listings
INSERT INTO public.listing_images (listing_id, storage_path, display_order, is_primary)
SELECT v.listing_id, v.storage_path, 1, TRUE
FROM (
  VALUES
    (
      'cccccccc-0000-0000-0000-000000000001'::uuid,
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80'
    ),
    (
      'cccccccc-0000-0000-0000-000000000002'::uuid,
      'https://images.unsplash.com/photo-1543339308-43e59d6b73a6?auto=format&fit=crop&w=800&q=80'
    ),
    (
      'cccccccc-0000-0000-0000-000000000003'::uuid,
      'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=800&q=80'
    ),
    (
      'cccccccc-0000-0000-0000-000000000004'::uuid,
      'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80'
    ),
    (
      'cccccccc-0000-0000-0000-000000000005'::uuid,
      'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80'
    ),
    (
      'cccccccc-0000-0000-0000-000000000006'::uuid,
      'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=800&q=80'
    )
) AS v(listing_id, storage_path)
WHERE EXISTS (SELECT 1 FROM public.listings l WHERE l.id = v.listing_id)
  AND NOT EXISTS (SELECT 1 FROM public.listing_images li WHERE li.listing_id = v.listing_id);

-- 2. Refresh the 3 expired seed listings so homepage spotlights & cards display cleanly
UPDATE public.listings
SET
  availability_status = 'AVAILABLE',
  confirm_before = pg_catalog.now() + interval '5 days',
  expires_at = pg_catalog.now() + interval '7 days',
  updated_at = pg_catalog.now()
WHERE id IN (
  'cccccccc-0000-0000-0000-000000000001'::uuid,
  'cccccccc-0000-0000-0000-000000000002'::uuid,
  'cccccccc-0000-0000-0000-000000000003'::uuid
)
AND availability_status = 'EXPIRED';

-- 3. Populate storefront_image_url on the 3 seed storefronts where NULL
UPDATE public.seller_profiles
SET
  storefront_image_url = CASE id
    WHEN 'bbbbbbbb-0000-0000-0000-000000000001'::uuid
      THEN 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=400&q=80'
    WHEN 'bbbbbbbb-0000-0000-0000-000000000002'::uuid
      THEN 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=400&q=80'
    WHEN 'bbbbbbbb-0000-0000-0000-000000000003'::uuid
      THEN 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=400&q=80'
    ELSE storefront_image_url
  END,
  updated_at = pg_catalog.now()
WHERE id IN (
  'bbbbbbbb-0000-0000-0000-000000000001'::uuid,
  'bbbbbbbb-0000-0000-0000-000000000002'::uuid,
  'bbbbbbbb-0000-0000-0000-000000000003'::uuid
)
AND storefront_image_url IS NULL;

-- 4. Fix all 20 auth_rls_initplan policies using (SELECT auth.uid())
ALTER POLICY "categories_admin_all"
  ON public.categories
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND (p.is_admin = TRUE OR p.is_super_admin = TRUE)
    )
  );

ALTER POLICY "halls_admin_all"
  ON public.halls
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND (p.is_admin = TRUE OR p.is_super_admin = TRUE)
    )
  );

ALTER POLICY "universities_admin_all"
  ON public.universities
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND (p.is_admin = TRUE OR p.is_super_admin = TRUE)
    )
  );

ALTER POLICY "listing_events_admin_all"
  ON public.listing_events
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND (p.is_admin = TRUE OR p.is_super_admin = TRUE)
    )
  );

ALTER POLICY "listing_events_seller_read"
  ON public.listing_events
  USING (
    EXISTS (
      SELECT 1
      FROM public.listings l
      JOIN public.seller_profiles sp ON sp.id = l.seller_id
      WHERE l.id = listing_events.listing_id
        AND sp.user_id = (SELECT auth.uid())
    )
  );

ALTER POLICY "listing_images_admin_all"
  ON public.listing_images
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND (p.is_admin = TRUE OR p.is_super_admin = TRUE)
    )
  );

ALTER POLICY "listing_images_seller_manage"
  ON public.listing_images
  USING (
    EXISTS (
      SELECT 1
      FROM public.listings l
      JOIN public.seller_profiles sp ON sp.id = l.seller_id
      WHERE l.id = listing_images.listing_id
        AND sp.user_id = (SELECT auth.uid())
    )
  );

ALTER POLICY "listings_admin_all"
  ON public.listings
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND (p.is_admin = TRUE OR p.is_super_admin = TRUE)
    )
  );

ALTER POLICY "listings_seller_insert_own"
  ON public.listings
  WITH CHECK (
    deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.seller_profiles sp
      WHERE sp.id = listings.seller_id
        AND sp.user_id = (SELECT auth.uid())
        AND sp.is_approved = TRUE
    )
  );

ALTER POLICY "listings_seller_read_own"
  ON public.listings
  USING (
    deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.seller_profiles sp
      WHERE sp.id = listings.seller_id
        AND sp.user_id = (SELECT auth.uid())
    )
  );

ALTER POLICY "listings_seller_update_own"
  ON public.listings
  USING (
    deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.seller_profiles sp
      WHERE sp.id = listings.seller_id
        AND sp.user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.seller_profiles sp
      WHERE sp.id = listings.seller_id
        AND sp.user_id = (SELECT auth.uid())
    )
  );

ALTER POLICY "profiles_admin_all"
  ON public.profiles
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND (p.is_admin = TRUE OR p.is_super_admin = TRUE)
    )
  );

ALTER POLICY "profiles_owner_insert"
  ON public.profiles
  WITH CHECK (
    (SELECT auth.uid()) = id
    AND is_admin = FALSE
  );

ALTER POLICY "profiles_owner_read"
  ON public.profiles
  USING ((SELECT auth.uid()) = id);

ALTER POLICY "profiles_owner_update"
  ON public.profiles
  USING ((SELECT auth.uid()) = id)
  WITH CHECK (
    (SELECT auth.uid()) = id
    AND is_admin = (
      SELECT p.is_admin
      FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
    )
  );

ALTER POLICY "reports_admin_all"
  ON public.reports
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND (p.is_admin = TRUE OR p.is_super_admin = TRUE)
    )
  );

ALTER POLICY "seller_profiles_admin_all"
  ON public.seller_profiles
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND (p.is_admin = TRUE OR p.is_super_admin = TRUE)
    )
  );

ALTER POLICY "seller_profiles_owner_insert"
  ON public.seller_profiles
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND is_approved = FALSE
  );

ALTER POLICY "seller_profiles_owner_read"
  ON public.seller_profiles
  USING ((SELECT auth.uid()) = user_id);

ALTER POLICY "seller_profiles_owner_update"
  ON public.seller_profiles
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND is_approved = (
      SELECT sp.is_approved
      FROM public.seller_profiles sp
      WHERE sp.id = seller_profiles.id
    )
  );

-- 5. Add covering indexes for the 6 unindexed foreign keys
CREATE INDEX IF NOT EXISTS idx_ad_campaigns_created_by
  ON public.ad_campaigns (created_by);

CREATE INDEX IF NOT EXISTS idx_ad_campaigns_hall_id
  ON public.ad_campaigns (hall_id);

CREATE INDEX IF NOT EXISTS idx_listing_events_actor_id
  ON public.listing_events (actor_id);

CREATE INDEX IF NOT EXISTS idx_reports_reporter_id
  ON public.reports (reporter_id);

CREATE INDEX IF NOT EXISTS idx_reports_reviewed_by
  ON public.reports (reviewed_by);

CREATE INDEX IF NOT EXISTS idx_seller_profiles_approved_by
  ON public.seller_profiles (approved_by);
