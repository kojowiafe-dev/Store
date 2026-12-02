export function resolveStorageImageUrl(
  path: string | null | undefined,
  supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
): string | null {
  if (!path) return null;
  const trimmed = path.trim();
  if (!trimmed) return null;

  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }

  if (!supabaseUrl) return null;
  const cleanBase = supabaseUrl.replace(/\/$/, '');
  const cleanPath = trimmed.replace(/^\/+/, '');
  return `${cleanBase}/storage/v1/object/public/product-images/${cleanPath}`;
}

const ALLOWED_REMOTE_IMAGE_HOSTS = ['images.unsplash.com'];

/**
 * Listing photo paths come from the client, so only accept images we host
 * (our Supabase storage bucket, or a relative path inside it) or the seed-image
 * CDN that next.config.ts already allows. Anything else could point buyers'
 * browsers at an arbitrary third-party server.
 */
export function isAllowedListingImagePath(
  path: string,
  supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
): boolean {
  const trimmed = path.trim();
  if (!trimmed || trimmed.length > 1024) return false;

  if (!/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    // Relative path inside the product-images bucket.
    return !trimmed.startsWith('/') && !trimmed.split('/').includes('..');
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return false;
  }

  if (url.protocol === 'https:' && ALLOWED_REMOTE_IMAGE_HOSTS.includes(url.hostname)) {
    return true;
  }

  if (supabaseUrl) {
    try {
      const base = new URL(supabaseUrl);
      if (
        url.origin === base.origin &&
        url.pathname.startsWith('/storage/v1/object/public/') &&
        !url.pathname.includes('..')
      ) {
        return true;
      }
    } catch {
      // fall through
    }
  }

  return false;
}
