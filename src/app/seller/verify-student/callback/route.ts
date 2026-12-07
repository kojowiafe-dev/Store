import { NextResponse, type NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient, createServerDbClient } from '@/lib/supabase/server';
import { isUgStudentEmail } from '@/lib/constants';

function redirectToDashboard(
  request: NextRequest,
  result: 'success' | 'failed'
) {
  const url = request.nextUrl.clone();
  url.pathname = '/seller';
  url.search = '';
  url.searchParams.set('ug_verification', result);
  return NextResponse.redirect(url);
}

/**
 * LEGACY (2026-12-07): verification is now by emailed code, because Microsoft
 * 365's link scanners could use up one-time links sent to UG student mail.
 * Kept only so links already sent still work or fail gracefully; safe to
 * delete (with its proxy.ts exemption) after a week or so.
 *
 * Landing point for the link sent by the former requestUgStudentVerification. Exchanging
 * the one-time code only succeeds for someone who received the email, so a
 * successful exchange for a @st.ug.edu.gh account proves inbox ownership.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  if (!code) return redirectToDashboard(request, 'failed');

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    const user = data?.user;

    if (error || !user || !isUgStudentEmail(user.email)) {
      return redirectToDashboard(request, 'failed');
    }

    const db = await createServerDbClient();
    const { data: seller, error: updateError } = await db
      .from('seller_profiles')
      .update({
        ug_student_verified: true,
        // Recorded so this inbox can't verify a second store (unique index).
        ug_verified_email: user.email!.toLowerCase(),
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', user.id)
      .select('storefront_slug')
      .maybeSingle();

    if (updateError || !seller) {
      return redirectToDashboard(request, 'failed');
    }

    revalidatePath('/seller');
    revalidatePath(`/store/${seller.storefront_slug}`);
    revalidatePath('/stores');
    return redirectToDashboard(request, 'success');
  } catch {
    return redirectToDashboard(request, 'failed');
  }
}
