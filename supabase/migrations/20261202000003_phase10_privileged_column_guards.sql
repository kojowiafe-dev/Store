-- Phase 10: close direct-API privilege holes.
--
-- The anon key ships to every browser, so anyone can call PostgREST directly
-- with their own session and skip the app's server actions. Row-level security
-- decides WHICH ROWS a user may write; it cannot say WHICH COLUMNS. The owner
-- update policies only pinned `is_approved`, so a seller could set their own
-- `is_featured`, `ug_student_verified` or `deleted_at`. Column guards belong in
-- BEFORE triggers, the same pattern prevent_is_admin_self_update() already uses
-- for admin flags.

-- 1. Who may touch privileged columns: the service role (server actions, cron),
--    direct database sessions (migrations, SQL editor), and admins.
CREATE OR REPLACE FUNCTION public.is_privileged_writer()
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF COALESCE(pg_catalog.current_setting('role', true), '') = 'service_role'
     OR session_user IN ('postgres', 'supabase_admin') THEN
    RETURN TRUE;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND (p.is_admin = TRUE OR p.is_super_admin = TRUE)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.is_privileged_writer() FROM PUBLIC, anon, authenticated;

-- 2. seller_profiles: approval, verification, featuring and moderation state.
CREATE OR REPLACE FUNCTION public.guard_seller_profile_privileged_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF public.is_privileged_writer() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.is_approved OR NEW.ug_student_verified OR NEW.is_featured
       OR NEW.approved_at IS NOT NULL OR NEW.approved_by IS NOT NULL
       OR NEW.featured_until IS NOT NULL OR NEW.featured_starts_at IS NOT NULL
       OR NEW.deleted_at IS NOT NULL OR NEW.scheduled_purge_at IS NOT NULL THEN
      RAISE EXCEPTION 'New storefronts cannot set approval, verification, featured or moderation fields.'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.user_id            IS DISTINCT FROM OLD.user_id
     OR NEW.is_approved        IS DISTINCT FROM OLD.is_approved
     OR NEW.approved_at        IS DISTINCT FROM OLD.approved_at
     OR NEW.approved_by        IS DISTINCT FROM OLD.approved_by
     OR NEW.ug_student_verified IS DISTINCT FROM OLD.ug_student_verified
     OR NEW.is_featured        IS DISTINCT FROM OLD.is_featured
     OR NEW.featured_until     IS DISTINCT FROM OLD.featured_until
     OR NEW.featured_starts_at IS DISTINCT FROM OLD.featured_starts_at
     OR NEW.deleted_at         IS DISTINCT FROM OLD.deleted_at
     OR NEW.scheduled_purge_at IS DISTINCT FROM OLD.scheduled_purge_at THEN
    RAISE EXCEPTION 'Approval, verification, featured and moderation fields are managed by Campus Store.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_seller_profile_privileged_columns() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_seller_profile_privileged_columns ON public.seller_profiles;
CREATE TRIGGER trg_guard_seller_profile_privileged_columns
  BEFORE INSERT OR UPDATE ON public.seller_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_seller_profile_privileged_columns();

-- 3. listings: featuring, ownership and admin takedowns.
CREATE OR REPLACE FUNCTION public.guard_listing_privileged_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF public.is_privileged_writer() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.is_featured OR NEW.featured_until IS NOT NULL
       OR NEW.featured_starts_at IS NOT NULL OR NEW.deleted_at IS NOT NULL
       OR NEW.availability_status = 'REMOVED' THEN
      RAISE EXCEPTION 'New listings cannot set featured or moderation fields.'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.seller_id             IS DISTINCT FROM OLD.seller_id
     OR NEW.is_featured        IS DISTINCT FROM OLD.is_featured
     OR NEW.featured_until     IS DISTINCT FROM OLD.featured_until
     OR NEW.featured_starts_at IS DISTINCT FROM OLD.featured_starts_at
     -- A removed listing (seller delete or admin takedown) stays removed.
     OR (OLD.availability_status = 'REMOVED'
         AND NEW.availability_status IS DISTINCT FROM OLD.availability_status)
     OR (OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL) THEN
    RAISE EXCEPTION 'Featured, ownership and moderation fields are managed by Campus Store.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_listing_privileged_columns() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_listing_privileged_columns ON public.listings;
CREATE TRIGGER trg_guard_listing_privileged_columns
  BEFORE INSERT OR UPDATE ON public.listings
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_listing_privileged_columns();

-- 4. profiles: the existing trigger only covers UPDATE, and the insert policy
--    only pins is_admin. Close INSERT for both admin flags.
CREATE OR REPLACE FUNCTION public.prevent_admin_flags_on_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (NEW.is_admin OR NEW.is_super_admin)
     AND COALESCE(pg_catalog.current_setting('role', true), '') != 'service_role'
     AND session_user NOT IN ('postgres', 'supabase_admin') THEN
    RAISE EXCEPTION 'Admin role flags may only be set by an administrative routine.'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_admin_flags_on_insert() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_prevent_admin_flags_on_insert ON public.profiles;
CREATE TRIGGER trg_prevent_admin_flags_on_insert
  BEFORE INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_admin_flags_on_insert();

ALTER POLICY "profiles_owner_insert"
  ON public.profiles
  WITH CHECK (
    (SELECT auth.uid()) = id
    AND is_admin = FALSE
    AND is_super_admin = FALSE
  );

-- 5. Reports go through submitReport (validated + rate limited, service role).
--    The open anon INSERT policy let anyone skip both and set any status.
DROP POLICY IF EXISTS "reports_submit" ON public.reports;

-- 6. Stores an admin deleted (pending purge) must vanish from public reads too,
--    not just from the app's own queries.
ALTER POLICY "seller_profiles_public_read_approved"
  ON public.seller_profiles
  USING (is_approved = TRUE AND deleted_at IS NULL);

ALTER POLICY "profiles_public_read_approved_sellers"
  ON public.profiles
  USING (
    is_active = TRUE
    AND EXISTS (
      SELECT 1 FROM public.seller_profiles sp
      WHERE sp.user_id = profiles.id
        AND sp.is_approved = TRUE
        AND sp.deleted_at IS NULL
    )
  );

ALTER POLICY "listings_public_read"
  ON public.listings
  USING (
    deleted_at IS NULL
    AND availability_status IN ('AVAILABLE', 'NEEDS_CONFIRMATION')
    AND (expires_at IS NULL OR expires_at > pg_catalog.now())
    AND EXISTS (
      SELECT 1 FROM public.seller_profiles sp
      WHERE sp.id = listings.seller_id
        AND sp.is_approved = TRUE
        AND sp.deleted_at IS NULL
    )
  );

ALTER POLICY "listing_images_public_read"
  ON public.listing_images
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      JOIN public.seller_profiles sp ON sp.id = l.seller_id
      WHERE l.id = listing_images.listing_id
        AND l.deleted_at IS NULL
        AND l.availability_status IN ('AVAILABLE', 'NEEDS_CONFIRMATION')
        AND (l.expires_at IS NULL OR l.expires_at > pg_catalog.now())
        AND sp.is_approved = TRUE
        AND sp.deleted_at IS NULL
    )
  );

-- 7. Visitors only need a seller's public card, not which accounts are admins.
--    Column privileges narrow what anon can SELECT; RLS still picks the rows.
REVOKE SELECT ON public.profiles FROM anon;
GRANT SELECT (id, display_name, whatsapp_number, avatar_url, bio, is_active)
  ON public.profiles TO anon;
