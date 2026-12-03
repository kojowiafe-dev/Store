-- Phase 6: Fix COALESCE in hardened trigger functions, enforce single Super Admin,
-- and remove wiafejeremiah@gmail.com from admin roles.

CREATE OR REPLACE FUNCTION public.trg_listings_search_vector_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.search_vector :=
    pg_catalog.setweight(pg_catalog.to_tsvector('pg_catalog.english', COALESCE(NEW.title, '')), 'A') ||
    pg_catalog.setweight(pg_catalog.to_tsvector('pg_catalog.english', COALESCE(NEW.description, '')), 'B');
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_is_admin_self_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (NEW.is_admin IS DISTINCT FROM OLD.is_admin
      OR NEW.is_super_admin IS DISTINCT FROM OLD.is_super_admin)
     AND COALESCE(pg_catalog.current_setting('role', true), '') != 'service_role'
     AND session_user NOT IN ('postgres', 'supabase_admin') THEN
    RAISE EXCEPTION 'Admin role flags may only be altered by an administrative database script or service_role routine.';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_is_admin_self_update() FROM PUBLIC, anon, authenticated;

UPDATE public.profiles p
SET
  is_super_admin = FALSE,
  is_admin = FALSE,
  updated_at = pg_catalog.now()
FROM auth.users u
WHERE p.id = u.id
  AND pg_catalog.lower(u.email) = 'wiafejeremiah@gmail.com';

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_single_super_admin
  ON public.profiles ((1))
  WHERE is_super_admin = TRUE;
