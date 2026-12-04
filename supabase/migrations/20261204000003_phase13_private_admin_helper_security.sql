-- =============================================================================
-- Phase 13: Move SECURITY DEFINER admin helper to non-exposed `private` schema
-- =============================================================================
-- Resolves Supabase Security Advisor warnings:
--   - anon_security_definer_function_executable
--   - authenticated_security_definer_function_executable
-- by moving `is_current_user_admin()` out of the PostgREST-exposed `public`
-- schema into `private`, while keeping all RLS policies fast and recursion-free.
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS private;

REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.is_current_user_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND (p.is_admin = true OR p.is_super_admin = true)
  );
$$;

REVOKE ALL ON FUNCTION private.is_current_user_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_current_user_admin() TO authenticated;

ALTER POLICY profiles_admin_all ON public.profiles
  USING ((SELECT private.is_current_user_admin()))
  WITH CHECK ((SELECT private.is_current_user_admin()));

ALTER POLICY seller_profiles_admin_all ON public.seller_profiles
  USING ((SELECT private.is_current_user_admin()))
  WITH CHECK ((SELECT private.is_current_user_admin()));

ALTER POLICY listings_admin_all ON public.listings
  USING ((SELECT private.is_current_user_admin()))
  WITH CHECK ((SELECT private.is_current_user_admin()));

ALTER POLICY listing_images_admin_all ON public.listing_images
  USING ((SELECT private.is_current_user_admin()))
  WITH CHECK ((SELECT private.is_current_user_admin()));

ALTER POLICY listing_events_admin_all ON public.listing_events
  USING ((SELECT private.is_current_user_admin()))
  WITH CHECK ((SELECT private.is_current_user_admin()));

ALTER POLICY categories_admin_all ON public.categories
  USING ((SELECT private.is_current_user_admin()))
  WITH CHECK ((SELECT private.is_current_user_admin()));

ALTER POLICY halls_admin_all ON public.halls
  USING ((SELECT private.is_current_user_admin()))
  WITH CHECK ((SELECT private.is_current_user_admin()));

ALTER POLICY universities_admin_all ON public.universities
  USING ((SELECT private.is_current_user_admin()))
  WITH CHECK ((SELECT private.is_current_user_admin()));

ALTER POLICY reports_admin_all ON public.reports
  USING ((SELECT private.is_current_user_admin()))
  WITH CHECK ((SELECT private.is_current_user_admin()));

ALTER POLICY "Admins can manage ad campaigns" ON public.ad_campaigns
  USING ((SELECT private.is_current_user_admin()))
  WITH CHECK ((SELECT private.is_current_user_admin()));

ALTER POLICY platform_settings_admin_all ON public.platform_settings
  USING ((SELECT private.is_current_user_admin()))
  WITH CHECK ((SELECT private.is_current_user_admin()));

REVOKE ALL ON FUNCTION public.is_current_user_admin() FROM PUBLIC, anon, authenticated;
