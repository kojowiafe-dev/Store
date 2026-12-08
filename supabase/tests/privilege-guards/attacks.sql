\set ON_ERROR_STOP 0
\set QUIET 1
CREATE FUNCTION pg_temp.try(label text, stmt text, as_role text, sub text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE n int;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', coalesce(sub,''), true);
  EXECUTE format('SET LOCAL ROLE %I', as_role);
  EXECUTE stmt; GET DIAGNOSTICS n = ROW_COUNT;
  RESET ROLE;
  RETURN rpad(label, 58) || CASE WHEN n = 0 THEN 'BLOCKED (0 rows)' ELSE 'ALLOWED (' || n || ' rows)' END;
EXCEPTION WHEN others THEN
  RESET ROLE;
  RETURN rpad(label, 58) || 'BLOCKED: ' || left(SQLERRM, 60);
END $$;
\pset tuples_only on
\pset format unaligned
BEGIN;
SELECT pg_temp.try('seller: feature own store',            $q$UPDATE seller_profiles SET is_featured = true, featured_until = '2099-01-01' WHERE store_name='Akua'$q$, 'authenticated','00000000-0000-0000-0000-0000000000a1');
SELECT pg_temp.try('seller: fake UG verified badge',       $q$UPDATE seller_profiles SET ug_student_verified = true WHERE store_name='Akua'$q$, 'authenticated','00000000-0000-0000-0000-0000000000a1');
SELECT pg_temp.try('seller: claim a UG verified email',     $q$UPDATE seller_profiles SET ug_verified_email = 'kwame@st.ug.edu.gh' WHERE store_name='Akua'$q$, 'authenticated','00000000-0000-0000-0000-0000000000a1');
SELECT pg_temp.try('seller: read pending UG codes',         $q$SELECT * FROM ug_email_verifications$q$, 'authenticated','00000000-0000-0000-0000-0000000000a1');
SELECT pg_temp.try('seller: plant own UG code',             $q$INSERT INTO ug_email_verifications (seller_id,email,code_hash,expires_at) VALUES ('00000000-0000-0000-0000-0000000000b1','kwame@st.ug.edu.gh','x','2099-01-01')$q$, 'authenticated','00000000-0000-0000-0000-0000000000a1');
SELECT pg_temp.try('seller: tamper with purge schedule',   $q$UPDATE seller_profiles SET scheduled_purge_at = '2099-01-01' WHERE store_name='Akua'$q$, 'authenticated','00000000-0000-0000-0000-0000000000a1');
SELECT pg_temp.try('seller: feature own listing',          $q$UPDATE listings SET is_featured = true WHERE title='Jollof'$q$, 'authenticated','00000000-0000-0000-0000-0000000000a1');
SELECT pg_temp.try('seller: revive admin-removed listing', $q$UPDATE listings SET availability_status='AVAILABLE' WHERE title='Taken down'$q$, 'authenticated','00000000-0000-0000-0000-0000000000a1');
SELECT pg_temp.try('seller: insert pre-featured listing',  $q$INSERT INTO listings (seller_id,title,is_featured) VALUES ('00000000-0000-0000-0000-0000000000b1','Boosted',true)$q$, 'authenticated','00000000-0000-0000-0000-0000000000a1');
SELECT pg_temp.try('new user: insert self as super admin', $q$INSERT INTO profiles (id,display_name,whatsapp_number,is_super_admin) VALUES ('00000000-0000-0000-0000-0000000000e1','Eve','+233501234569',true)$q$, 'authenticated','00000000-0000-0000-0000-0000000000e1');
SELECT pg_temp.try('anon: insert report directly',         $q$INSERT INTO reports (reason,status) VALUES ('spam','dismissed')$q$, 'anon', null);
SELECT pg_temp.try('anon: read admin flags',               $q$SELECT is_admin FROM profiles$q$, 'anon', null);
SELECT '--- legitimate actions (must stay ALLOWED) ---';
SELECT pg_temp.try('seller: rename own store',             $q$UPDATE seller_profiles SET store_name='Akua Delights' WHERE user_id='00000000-0000-0000-0000-0000000000a1'$q$, 'authenticated','00000000-0000-0000-0000-0000000000a1');
SELECT pg_temp.try('seller: mark own listing sold out',    $q$UPDATE listings SET availability_status='SOLD_OUT' WHERE title='Jollof'$q$, 'authenticated','00000000-0000-0000-0000-0000000000a1');
SELECT pg_temp.try('service_role: record UG verified email', $q$UPDATE seller_profiles SET ug_student_verified = true, ug_verified_email = 'akua@st.ug.edu.gh' WHERE store_name LIKE 'Akua%'$q$, 'service_role', null);
SELECT pg_temp.try('service_role: feature listing',        $q$UPDATE listings SET is_featured = true WHERE title='Jollof'$q$, 'service_role', null);
SELECT pg_temp.try('anon: read seller public card',        $q$SELECT display_name, whatsapp_number FROM profiles$q$, 'anon', null);
ROLLBACK;
