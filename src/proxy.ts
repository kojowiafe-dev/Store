import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from '@/lib/admin-session';
import type { Database } from '@/types/database.types';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const pathname = request.nextUrl.pathname;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Verify special interim admin cookie first (works in both offline preview & live Supabase)
  const adminSession = await verifyAdminSessionToken(
    request.cookies.get(ADMIN_SESSION_COOKIE)?.value
  );

  if (pathname.startsWith('/admin') && adminSession) {
    if (pathname.startsWith('/admin/login')) {
      const url = request.nextUrl.clone();
      url.pathname = '/admin';
      url.search = '';
      return NextResponse.redirect(url);
    }
    if (
      (pathname.startsWith('/admin/team') || pathname.startsWith('/admin/categories')) &&
      adminSession.role !== 'super_admin'
    ) {
      const url = request.nextUrl.clone();
      url.pathname = '/admin';
      url.search = '';
      url.searchParams.set('error', 'super_admin_required');
      return NextResponse.redirect(url);
    }
    return response;
  }

  // If Supabase environment is not yet configured, still guard /admin/* while allowing public browsing
  if (!supabaseUrl || !supabaseAnonKey) {
    if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
      const url = request.nextUrl.clone();
      url.pathname = '/admin/login';
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }
    return response;
  }

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Redirect authenticated sellers away from login/register pages directly to dashboard
  if (
    user &&
    (pathname.startsWith('/seller/login') || pathname.startsWith('/seller/register'))
  ) {
    const url = request.nextUrl.clone();
    url.pathname = '/seller';
    url.search = '';
    return NextResponse.redirect(url);
  }

  // Protect seller portal routes (allow login, register, reset-password, and public promote info page)
  if (
    pathname.startsWith('/seller') &&
    !pathname.startsWith('/seller/login') &&
    !pathname.startsWith('/seller/register') &&
    !pathname.startsWith('/seller/reset-password') &&
    !pathname.startsWith('/seller/verify-student/callback') &&
    !pathname.startsWith('/seller/promote')
  ) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = '/seller/login';
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }
  }

  // Protect admin routes: must have special admin session or Supabase user with is_admin / is_super_admin
  if (pathname.startsWith('/admin')) {
    if (pathname.startsWith('/admin/login')) {
      if (user) {
        const { data: profile, error: profErr } = await supabase
          .from('profiles')
          .select('is_admin, is_super_admin')
          .eq('id', user.id)
          .maybeSingle();

        let hasAdmin = false;
        if (profErr) {
          const legacy = await supabase
            .from('profiles')
            .select('is_admin')
            .eq('id', user.id)
            .maybeSingle();
          hasAdmin = Boolean(legacy.data?.is_admin);
        } else {
          hasAdmin = Boolean(profile?.is_admin || profile?.is_super_admin);
        }

        if (hasAdmin) {
          const url = request.nextUrl.clone();
          url.pathname = '/admin';
          url.search = '';
          return NextResponse.redirect(url);
        }
      }
      return response;
    }

    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = '/admin/login';
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }

    const { data: profile, error: profErr } = await supabase
      .from('profiles')
      .select('is_admin, is_super_admin')
      .eq('id', user.id)
      .maybeSingle();

    let isAdmin = false;
    let isSuperAdmin = false;
    if (profErr) {
      const legacy = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', user.id)
        .maybeSingle();
      isAdmin = Boolean(legacy.data?.is_admin);
    } else {
      isSuperAdmin = Boolean(profile?.is_super_admin);
      isAdmin = Boolean(profile?.is_admin) || isSuperAdmin;
    }

    if (!isAdmin) {
      const url = request.nextUrl.clone();
      url.pathname = '/admin/login';
      url.search = '';
      url.searchParams.set('error', 'not_admin');
      return NextResponse.redirect(url);
    }

    if (
      (pathname.startsWith('/admin/team') || pathname.startsWith('/admin/categories')) &&
      !isSuperAdmin
    ) {
      const url = request.nextUrl.clone();
      url.pathname = '/admin';
      url.search = '';
      url.searchParams.set('error', 'super_admin_required');
      return NextResponse.redirect(url);
    }
  }

  return response;
}

export const config = {
  matcher: ['/seller/:path*', '/admin/:path*'],
};
