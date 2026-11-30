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
