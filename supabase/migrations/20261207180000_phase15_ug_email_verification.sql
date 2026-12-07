-- Phase 15: UG Student Verified for sellers who signed up with a personal email.
--
-- Until now the badge could only be earned by sellers whose LOGIN email was
-- @st.ug.edu.gh (magic link to that inbox). A seller who signed up with Gmail
-- now confirms a separate @st.ug.edu.gh address with a 6-digit emailed code.
--
-- 1. seller_profiles.ug_verified_email: the UG inbox that earned the badge.
--    Unique (case-insensitive), so one student email can verify one store.
--    Managed by Campus Store only: added to the privileged-column guard.
-- 2. ug_email_verifications: one pending code per store (hashed, expiring,
--    attempt-limited). Server-only: RLS on, no policies, no grants.

-- 1 ---------------------------------------------------------------------------
ALTER TABLE public.seller_profiles
  ADD COLUMN IF NOT EXISTS ug_verified_email TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS seller_profiles_ug_verified_email_unique
  ON public.seller_profiles (lower(ug_verified_email))
  WHERE ug_verified_email IS NOT NULL;

-- Stores already verified through their UG login email keep that address on
-- record, so it can't be used to verify a second store.
UPDATE public.seller_profiles sp
SET ug_verified_email = lower(u.email)
FROM auth.users u
WHERE u.id = sp.user_id
  AND sp.ug_student_verified = TRUE
  AND sp.ug_verified_email IS NULL
  AND lower(u.email) LIKE '%@st.ug.edu.gh'
  AND NOT EXISTS (
    SELECT 1 FROM public.seller_profiles other
    WHERE lower(other.ug_verified_email) = lower(u.email)
  );

-- Same guard as phase 10, plus ug_verified_email.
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
       OR NEW.ug_verified_email IS NOT NULL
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
     OR NEW.ug_verified_email  IS DISTINCT FROM OLD.ug_verified_email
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

-- 2 ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ug_email_verifications (
  seller_id   UUID        PRIMARY KEY REFERENCES public.seller_profiles(id) ON DELETE CASCADE,
  email       TEXT        NOT NULL CHECK (lower(email) LIKE '%@st.ug.edu.gh'),
  code_hash   TEXT        NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  attempts    INTEGER     NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.ug_email_verifications IS
  'Pending UG email codes (SHA-256 hashed, 15 min, 5 attempts). Server-only.';

ALTER TABLE public.ug_email_verifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ug_email_verifications FROM anon, authenticated;
