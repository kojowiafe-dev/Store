-- Phase 14: three more University of Ghana halls for the live site.
--
-- Elizabeth Frances Sey Hall, Hilla Limann Hall and Alexander Kwapong Hall,
-- with the same names and slugs the admin "UG hall presets" quick-add uses
-- (and supabase/seed.sql). Data only, no schema change.
--
-- Safe to re-run: a hall is skipped if one with the same slug OR the same
-- name (any letter case) already exists for UG, e.g. if an admin added it
-- by hand from Admin -> Halls first.

INSERT INTO public.halls (university_id, name, slug, is_active)
SELECT u.id, h.name, h.slug, TRUE
FROM public.universities u
CROSS JOIN (VALUES
  ('Elizabeth Frances Sey Hall', 'elizabeth-frances-sey-hall'),
  ('Hilla Limann Hall',          'hilla-limann-hall'),
  ('Alexander Kwapong Hall',     'alexander-kwapong-hall')
) AS h(name, slug)
WHERE u.slug = 'ug'
  AND NOT EXISTS (
    SELECT 1 FROM public.halls x
    WHERE x.university_id = u.id
      AND (x.slug = h.slug OR lower(x.name) = lower(h.name))
  );
