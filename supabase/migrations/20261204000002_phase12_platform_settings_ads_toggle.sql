-- =============================================================================
-- Phase 12: Platform settings table with global ads_enabled toggle
-- =============================================================================
-- Allows administrators to enable or disable all advertisements, featured
-- promotions, and ad CTAs across the marketplace without redeploying or losing
-- saved ad campaign history. Defaults to false for the initial pilot launch.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.platform_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'platform_settings'
      AND policyname = 'platform_settings_public_read'
  ) THEN
    CREATE POLICY platform_settings_public_read
      ON public.platform_settings
      FOR SELECT
      TO anon, authenticated
      USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'platform_settings'
      AND policyname = 'platform_settings_admin_all'
  ) THEN
    CREATE POLICY platform_settings_admin_all
      ON public.platform_settings
      FOR ALL
      TO authenticated
      USING ((SELECT public.is_current_user_admin()))
      WITH CHECK ((SELECT public.is_current_user_admin()));
  END IF;
END $$;

INSERT INTO public.platform_settings (key, value)
VALUES ('ads_enabled', 'false'::jsonb)
ON CONFLICT (key) DO NOTHING;
