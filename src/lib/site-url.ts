import { headers } from 'next/headers';

/**
 * Canonical absolute site URL for links sent by email (password reset, UG
 * verification). Prefers NEXT_PUBLIC_SITE_URL so a spoofed Host header can't
 * redirect the link elsewhere; Supabase's redirect allow-list is the second guard.
 */
export async function getSiteUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, '');

  const headerStore = await headers();
  const host = headerStore.get('host');
  const origin =
    headerStore.get('origin') ||
    (host
      ? `${headerStore.get('x-forwarded-proto') ?? 'http'}://${host}`
      : null);

  return (origin || 'http://localhost:3000').replace(/\/$/, '');
}
