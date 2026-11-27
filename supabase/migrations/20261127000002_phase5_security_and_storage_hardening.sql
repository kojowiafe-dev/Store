-- Phase 5 Security & Storage Hardening:
-- 1. Provision public 'product-images' storage bucket matching STORAGE_BUCKET_PRODUCT_IMAGES
-- 2. Add idempotent Storage RLS policies for 'product-images'
-- 3. Lock down search_path on all public functions and revoke direct RPC execute on SECURITY DEFINER functions
-- 4. Tighten public.ad_campaigns RLS policy to authenticated admins only

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  TRUE,
  2097152,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'product_images_public_read'
  ) THEN
    CREATE POLICY "product_images_public_read"
      ON storage.objects FOR SELECT
      TO anon, authenticated
      USING (bucket_id = 'product-images');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'product_images_owner_insert'
  ) THEN
    CREATE POLICY "product_images_owner_insert"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (
        bucket_id = 'product-images'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'product_images_owner_update'
  ) THEN
    CREATE POLICY "product_images_owner_update"
      ON storage.objects FOR UPDATE
      TO authenticated
      USING (
        bucket_id = 'product-images'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      )
      WITH CHECK (
        bucket_id = 'product-images'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'product_images_owner_delete'
  ) THEN
    CREATE POLICY "product_images_owner_delete"
      ON storage.objects FOR DELETE
      TO authenticated
      USING (
        bucket_id = 'product-images'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      );
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.trg_listings_search_vector_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.search_vector :=
    pg_catalog.setweight(pg_catalog.to_tsvector('pg_catalog.english', pg_catalog.coalesce(NEW.title, '')), 'A') ||
    pg_catalog.setweight(pg_catalog.to_tsvector('pg_catalog.english', pg_catalog.coalesce(NEW.description, '')), 'B');
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := pg_catalog.now();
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
     AND pg_catalog.coalesce(pg_catalog.current_setting('role', true), '') != 'service_role'
     AND session_user NOT IN ('postgres', 'supabase_admin') THEN
    RAISE EXCEPTION 'Admin role flags may only be altered by an administrative database script or service_role routine.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.process_listing_expiry_transitions()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_needs_confirm_count INTEGER := 0;
  v_expired_count       INTEGER := 0;
  v_batch_ids           UUID[];
BEGIN
  SELECT pg_catalog.array_agg(id) INTO v_batch_ids
  FROM public.listings
  WHERE availability_status = 'AVAILABLE'
    AND confirm_before <= pg_catalog.now()
    AND deleted_at IS NULL;

  IF v_batch_ids IS NOT NULL THEN
    UPDATE public.listings
       SET availability_status = 'NEEDS_CONFIRMATION',
           updated_at          = pg_catalog.now()
     WHERE id = ANY(v_batch_ids);

    GET DIAGNOSTICS v_needs_confirm_count = ROW_COUNT;

    INSERT INTO public.listing_events (listing_id, actor_id, event_type, payload)
    SELECT id, NULL, 'needs_confirmation_triggered', pg_catalog.jsonb_build_object('triggered_at', pg_catalog.now())
    FROM pg_catalog.unnest(v_batch_ids) AS id;
  END IF;

  SELECT pg_catalog.array_agg(id) INTO v_batch_ids
  FROM public.listings
  WHERE availability_status = 'NEEDS_CONFIRMATION'
    AND expires_at <= pg_catalog.now()
    AND deleted_at IS NULL;

  IF v_batch_ids IS NOT NULL THEN
    UPDATE public.listings
       SET availability_status = 'EXPIRED',
           updated_at          = pg_catalog.now()
     WHERE id = ANY(v_batch_ids);

    GET DIAGNOSTICS v_expired_count = ROW_COUNT;

    INSERT INTO public.listing_events (listing_id, actor_id, event_type, payload)
    SELECT id, NULL, 'expired', pg_catalog.jsonb_build_object('expired_at', pg_catalog.now())
    FROM pg_catalog.unnest(v_batch_ids) AS id;
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'needs_confirmation_updated', v_needs_confirm_count,
    'expired_updated', v_expired_count,
    'executed_at', pg_catalog.now()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_is_admin_self_update() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.process_listing_expiry_transitions() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_listing_expiry_transitions() TO service_role;

ALTER POLICY "Admins can manage ad campaigns"
  ON public.ad_campaigns
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND (p.is_admin = TRUE OR p.is_super_admin = TRUE)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND (p.is_admin = TRUE OR p.is_super_admin = TRUE)
    )
  );
