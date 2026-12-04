-- =============================================================================
-- Phase 11: Fix infinite RLS recursion (42P17) on public.profiles
-- =============================================================================
-- `profiles_admin_all` previously queried `public.profiles` directly inside a
-- policy on `public.profiles`, causing Postgres 42P17 ("infinite recursion
-- detected in policy for relation profiles") whenever any authenticated user
-- (including Super Admins in src/proxy.ts and getCurrentViewer) queried
-- `public.profiles` or any table whose admin policy referenced `profiles`.
--
-- Using a STABLE SECURITY DEFINER helper with locked search_path breaks the
-- recursion while preserving initPlan performance and least-privilege access.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.is_current_user_admin()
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

REVOKE ALL ON FUNCTION public.is_current_user_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_current_user_admin() TO authenticated;

ALTER POLICY profiles_admin_all ON public.profiles
  USING ((SELECT public.is_current_user_admin()))
  WITH CHECK ((SELECT public.is_current_user_admin()));

ALTER POLICY profiles_owner_update ON public.profiles
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

ALTER POLICY seller_profiles_admin_all ON public.seller_profiles
  USING ((SELECT public.is_current_user_admin()))
  WITH CHECK ((SELECT public.is_current_user_admin()));

ALTER POLICY seller_profiles_owner_update ON public.seller_profiles
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

ALTER POLICY listings_admin_all ON public.listings
  USING ((SELECT public.is_current_user_admin()))
  WITH CHECK ((SELECT public.is_current_user_admin()));

ALTER POLICY listing_images_admin_all ON public.listing_images
  USING ((SELECT public.is_current_user_admin()))
  WITH CHECK ((SELECT public.is_current_user_admin()));

ALTER POLICY listing_events_admin_all ON public.listing_events
  USING ((SELECT public.is_current_user_admin()))
  WITH CHECK ((SELECT public.is_current_user_admin()));

ALTER POLICY categories_admin_all ON public.categories
  USING ((SELECT public.is_current_user_admin()))
  WITH CHECK ((SELECT public.is_current_user_admin()));

ALTER POLICY halls_admin_all ON public.halls
  USING ((SELECT public.is_current_user_admin()))
  WITH CHECK ((SELECT public.is_current_user_admin()));

ALTER POLICY universities_admin_all ON public.universities
  USING ((SELECT public.is_current_user_admin()))
  WITH CHECK ((SELECT public.is_current_user_admin()));

ALTER POLICY reports_admin_all ON public.reports
  USING ((SELECT public.is_current_user_admin()))
  WITH CHECK ((SELECT public.is_current_user_admin()));

ALTER POLICY "Admins can manage ad campaigns" ON public.ad_campaigns
  USING ((SELECT public.is_current_user_admin()))
  WITH CHECK ((SELECT public.is_current_user_admin()));
