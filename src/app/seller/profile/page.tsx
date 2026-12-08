import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ExternalLink, Store } from 'lucide-react';
import { createClient, createServerDbClient } from '@/lib/supabase/server';
import { DEMO_WHATSAPP_NUMBER, PILOT_HALL, isSupabaseConfigured } from '@/lib/constants';
import {
  SellerProfileForm,
  type SellerHallOption,
} from '@/components/seller/SellerProfileForm';
import type { StoreOperatingStatus } from '@/types/database.types';

export const dynamic = 'force-dynamic';

interface SellerSettingsData {
  id: string;
  hall_id: string;
  store_name: string;
  storefront_slug: string;
  store_description: string | null;
  storefront_image_url: string | null;
  is_approved: boolean;
  store_status?: StoreOperatingStatus;
  operating_hours_note?: string | null;
  primary_pickup_spot?: string | null;
  ug_student_verified?: boolean;
  halls: { name: string } | null;
}

export default async function SellerProfilePage() {
  let seller: SellerSettingsData | null = null;
  let displayName = 'Ama Osei';
  let whatsappNumber = DEMO_WHATSAPP_NUMBER;
  let bio = '';
  let avatarUrl = '';
  let userEmail: string | undefined;
  let halls: SellerHallOption[] = [
    { id: PILOT_HALL.id, name: PILOT_HALL.name, slug: PILOT_HALL.slug },
  ];

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      redirect('/seller/login');
    }

    userEmail = user.email;
    const db = await createServerDbClient();

    const [profileRes, hallsRes] = await Promise.all([
      db
        .from('profiles')
        .select('display_name, whatsapp_number, avatar_url, bio')
        .eq('id', user.id)
        .maybeSingle(),
      db
        .from('halls')
        .select('id, name, slug')
        .eq('is_active', true)
        .order('name', { ascending: true }),
    ]);

    if (profileRes.data) {
      displayName = profileRes.data.display_name;
      whatsappNumber = profileRes.data.whatsapp_number;
      bio = profileRes.data.bio ?? '';
      avatarUrl = profileRes.data.avatar_url ?? '';
    }

    if (hallsRes.data && hallsRes.data.length > 0) {
      halls = hallsRes.data;
    }

    let { data: sellerData, error: sellerErr } = await db
      .from('seller_profiles')
      .select(`
        id,
        hall_id,
        store_name,
        storefront_slug,
        store_description,
        storefront_image_url,
        is_approved,
        store_status,
        operating_hours_note,
        primary_pickup_spot,
        ug_student_verified,
        halls (
          name
        )
      `)
      .eq('user_id', user.id)
      .maybeSingle();

    if (sellerErr) {
      const legacy = await db
        .from('seller_profiles')
        .select(`
          id,
          hall_id,
          store_name,
          storefront_slug,
          store_description,
          storefront_image_url,
          is_approved,
          halls (
            name
          )
        `)
        .eq('user_id', user.id)
        .maybeSingle();
      sellerData = legacy.data as unknown as typeof sellerData;
      sellerErr = legacy.error;
    }

    seller = sellerData as unknown as SellerSettingsData | null;
  } else {
    userEmail = 'ama.osei@st.ug.edu.gh';
    seller = {
      id: 'bbbbbbbb-0000-0000-0000-000000000001',
      hall_id: PILOT_HALL.id,
      store_name: "Ama's Kitchen",
      storefront_slug: 'amas-kitchen',
      store_description:
        'Fresh, warm homemade student meals delivered hot to Jean Nelson AKA Hall.',
      storefront_image_url: null,
      is_approved: true,
      store_status: 'OPEN_NOW',
      operating_hours_note: 'Cooking & available until 10:30 PM',
      primary_pickup_spot: "Jean Nelson Porter's Lodge",
      ug_student_verified: true,
      halls: { name: PILOT_HALL.name },
    };
  }

  if (!seller) {
    redirect('/seller');
  }

  // Only a confirmed inbox counts: an @st.ug.edu.gh sign-in email alone proves nothing.
  const isUgVerified = Boolean(seller.ug_student_verified);

  return (
    <div className="max-w-5xl mx-auto space-y-5 animate-fade-up min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/seller"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Seller Dashboard</span>
        </Link>

        <Link
          href={`/store/${seller.storefront_slug}`}
          target="_blank"
          className="btn-secondary inline-flex items-center gap-1.5 text-xs font-medium text-ink px-3.5 py-1.5 rounded-full shadow-2xs transition-colors"
        >
          <span>View Public Store</span>
          <ExternalLink className="w-3 h-3 text-accent" />
        </Link>
      </div>

      <div className="surface-card p-5 sm:p-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-ink text-on-ink flex items-center justify-center shrink-0">
          <Store className="w-5 h-5 text-emerald-300" strokeWidth={1.75} />
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-ink">
            Storefront &amp; Profile Settings
          </h1>
          <p className="text-xs text-ink-subtle font-normal">
            Update your store branding, campus hall, WhatsApp order number, personal bio, and password.
          </p>
        </div>
      </div>

      <SellerProfileForm
        initialStoreName={seller.store_name}
        initialStorefrontSlug={seller.storefront_slug}
        initialHallId={seller.hall_id}
        initialDescription={seller.store_description ?? ''}
        initialStorefrontImageUrl={seller.storefront_image_url ?? ''}
        initialStatus={seller.store_status ?? 'OPEN_NOW'}
        initialOperatingNote={seller.operating_hours_note ?? ''}
        initialPickupSpot={seller.primary_pickup_spot ?? ''}
        initialDisplayName={displayName}
        initialWhatsappNumber={whatsappNumber}
        initialBio={bio}
        initialAvatarUrl={avatarUrl}
        userEmail={userEmail}
        isUgVerified={isUgVerified}
        isApproved={seller.is_approved}
        halls={halls}
      />
    </div>
  );
}
