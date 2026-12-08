-- Minimal stand-in for the Supabase schema: only the tables, columns, roles and
-- phase-7 policies the privilege-guard migration touches. Not a full schema copy.
-- Minimal Supabase-like environment
CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE SCHEMA auth; CREATE SCHEMA extensions;
CREATE TABLE auth.users (id uuid primary key, email text);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
GRANT USAGE ON SCHEMA auth, public TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;
CREATE TYPE listing_availability_status AS ENUM ('DRAFT','AVAILABLE','NEEDS_CONFIRMATION','SOLD_OUT','PAUSED','EXPIRED','REMOVED');
CREATE TABLE public.profiles (id uuid primary key, display_name text not null, whatsapp_number text not null, avatar_url text, bio text, is_admin boolean not null default false, is_super_admin boolean not null default false, is_active boolean not null default true);
CREATE TABLE public.seller_profiles (id uuid primary key default gen_random_uuid(), user_id uuid not null unique, store_name text not null, is_approved boolean not null default false, approved_at timestamptz, approved_by uuid, ug_student_verified boolean not null default false, is_featured boolean not null default false, featured_until timestamptz, featured_starts_at timestamptz, deleted_at timestamptz, scheduled_purge_at timestamptz);
CREATE TABLE public.listings (id uuid primary key default gen_random_uuid(), seller_id uuid not null references seller_profiles(id), title text not null, availability_status listing_availability_status not null default 'AVAILABLE', expires_at timestamptz, deleted_at timestamptz, is_featured boolean not null default false, featured_until timestamptz, featured_starts_at timestamptz);
CREATE TABLE public.listing_images (id uuid primary key default gen_random_uuid(), listing_id uuid references listings(id), storage_path text);
CREATE TABLE public.reports (id uuid primary key default gen_random_uuid(), listing_id uuid, reporter_id uuid, reason text, status text default 'pending');
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY; ALTER TABLE seller_profiles ENABLE ROW LEVEL SECURITY; ALTER TABLE listings ENABLE ROW LEVEL SECURITY; ALTER TABLE listing_images ENABLE ROW LEVEL SECURITY; ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
-- Existing policies (as of phase 7)
CREATE POLICY "profiles_owner_insert" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id AND is_admin = FALSE);
CREATE POLICY "profiles_owner_read" ON profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "profiles_public_read_approved_sellers" ON profiles FOR SELECT TO anon, authenticated USING (is_active);
CREATE POLICY "seller_profiles_public_read_approved" ON seller_profiles FOR SELECT TO anon, authenticated USING (is_approved = TRUE);
CREATE POLICY "seller_profiles_owner_read" ON seller_profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "seller_profiles_owner_insert" ON seller_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND is_approved = FALSE);
CREATE POLICY "seller_profiles_owner_update" ON seller_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "listings_public_read" ON listings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "listings_seller_read_own" ON listings FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM seller_profiles sp WHERE sp.id = listings.seller_id AND sp.user_id = auth.uid()));
CREATE POLICY "listings_seller_update_own" ON listings FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM seller_profiles sp WHERE sp.id = listings.seller_id AND sp.user_id = auth.uid()));
CREATE POLICY "listings_seller_insert_own" ON listings FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM seller_profiles sp WHERE sp.id = listings.seller_id AND sp.user_id = auth.uid()));
CREATE POLICY "listing_images_public_read" ON listing_images FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "reports_submit" ON reports FOR INSERT TO anon, authenticated WITH CHECK (TRUE);
-- Seed: seller (a1), admin (ad)
INSERT INTO profiles (id, display_name, whatsapp_number, is_admin) VALUES ('00000000-0000-0000-0000-0000000000a1','Seller','+233501234567',false), ('00000000-0000-0000-0000-0000000000ad','Admin','+233501234568',true);
INSERT INTO seller_profiles (id, user_id, store_name, is_approved) VALUES ('00000000-0000-0000-0000-0000000000b1','00000000-0000-0000-0000-0000000000a1','Akua',true);
INSERT INTO listings (id, seller_id, title) VALUES ('00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000b1','Jollof');
INSERT INTO listings (id, seller_id, title, availability_status) VALUES ('00000000-0000-0000-0000-0000000000c2','00000000-0000-0000-0000-0000000000b1','Taken down','REMOVED');
-- PostgREST connects as `authenticator` and switches role per request
CREATE ROLE authenticator LOGIN NOINHERIT PASSWORD 'x';
GRANT anon, authenticated, service_role TO authenticator;
