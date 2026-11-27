-- Phase 6: Link seller_profiles.user_id to public.profiles(id) so PostgREST
-- embedded joins (`profiles:user_id(...)`) resolve cleanly across public and admin queries.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'seller_profiles_user_id_profiles_fkey'
      AND conrelid = 'public.seller_profiles'::regclass
  ) THEN
    ALTER TABLE public.seller_profiles
      ADD CONSTRAINT seller_profiles_user_id_profiles_fkey
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
