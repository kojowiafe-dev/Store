-- Phase 5 Role-Based Admin Access Control:
-- Distinguish Super Admins (can add, promote, and revoke other admins) from Hall Admins.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_super_admin BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_profiles_super_admin
  ON public.profiles (id)
  WHERE is_super_admin = TRUE;

-- Allow SQL Editor / migration sessions (postgres / supabase_admin) as well as service_role
-- to update admin role flags, while still blocking self-escalation from client sessions.
CREATE OR REPLACE FUNCTION public.prevent_is_admin_self_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF (NEW.is_admin IS DISTINCT FROM OLD.is_admin
      OR NEW.is_super_admin IS DISTINCT FROM OLD.is_super_admin)
     AND coalesce(current_setting('role', true), '') != 'service_role'
     AND session_user NOT IN ('postgres', 'supabase_admin') THEN
    RAISE EXCEPTION 'Admin role flags may only be altered by an administrative database script or service_role routine.';
  END IF;
  RETURN NEW;
END;
$$;
