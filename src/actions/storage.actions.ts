'use server';

import { createClient, createServerDbClient } from '@/lib/supabase/server';
import {
  MAX_LISTING_PHOTOS,
  MAX_PHOTO_SIZE_BYTES,
  STORAGE_BUCKET_PRODUCT_IMAGES,
  getErrorMessage,
  isSupabaseConfigured,
} from '@/lib/constants';
import { IMAGE_EXTENSIONS, detectImageType } from '@/lib/image-signature';
import { RATE_LIMITS, RATE_LIMIT_MESSAGE, consumeRateLimit } from '@/lib/rate-limit';
import type { ActionResult } from '@/types/api.types';

type DbClient = Awaited<ReturnType<typeof createServerDbClient>>;

/**
 * Validate one image and store it under the owner's folder. Both upload
 * actions share this, so the rules live in exactly one place.
 *
 * - Size is checked before reading the body into memory.
 * - The type comes from the file's bytes, never from `file.type` or its name.
 * - The object name is a random UUID: unguessable and collision-free.
 */
async function storeValidatedImage(
  db: DbClient,
  userId: string,
  file: File,
  prefix: string
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (file.size > MAX_PHOTO_SIZE_BYTES) {
    return { ok: false, error: `"${file.name}" exceeds the 2 MB size limit.` };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = detectImageType(bytes);
  if (!contentType) {
    return {
      ok: false,
      error: `"${file.name}" is not a supported image. Use JPG, PNG, or WebP.`,
    };
  }

  const filePath = `${userId}/${prefix}${crypto.randomUUID()}.${IMAGE_EXTENSIONS[contentType]}`;
  const { error: uploadError } = await db.storage
    .from(STORAGE_BUCKET_PRODUCT_IMAGES)
    .upload(filePath, bytes, { contentType, cacheControl: '3600', upsert: false });

  if (uploadError) {
    console.error('[storage] upload failed:', uploadError);
    return { ok: false, error: `Failed to upload "${file.name}". Please try again.` };
  }

  const { data } = db.storage.from(STORAGE_BUCKET_PRODUCT_IMAGES).getPublicUrl(filePath);
  return { ok: true, url: data.publicUrl };
}

export async function uploadListingPhotos(
  formData: FormData
): Promise<ActionResult<{ urls: string[] }>> {
  try {
    if (!isSupabaseConfigured()) {
      return { success: true, data: { urls: [] } };
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: 'You must be signed in to upload photos.' };
    }

    const rawFiles = formData.getAll('files');
    const files = rawFiles.filter((entry): entry is File => entry instanceof File);

    if (files.length === 0) {
      return { success: true, data: { urls: [] } };
    }

    if (files.length > MAX_LISTING_PHOTOS) {
      return {
        success: false,
        error: `You can upload at most ${MAX_LISTING_PHOTOS} photos per listing.`,
      };
    }

    const allowed = await consumeRateLimit('image-upload', user.id, RATE_LIMITS.imageUploadPerUser);
    if (!allowed) return { success: false, error: RATE_LIMIT_MESSAGE };

    // The bucket itself is provisioned by the phase 5 storage migration.
    const db = await createServerDbClient();
    const urls: string[] = [];

    for (const file of files) {
      const stored = await storeValidatedImage(db, user.id, file, '');
      if (!stored.ok) return { success: false, error: stored.error };
      urls.push(stored.url);
    }

    return { success: true, data: { urls } };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'Failed to upload product photos.'),
    };
  }
}

export async function uploadSellerImage(
  formData: FormData
): Promise<ActionResult<{ url: string }>> {
  try {
    if (!isSupabaseConfigured()) {
      return {
        success: false,
        error: 'Supabase is not configured. Connect Supabase to upload images.',
      };
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: 'You must be signed in to upload an image.' };
    }

    const fileEntry = formData.get('file');
    const kindEntry = formData.get('kind');
    const kind = kindEntry === 'avatar' ? 'avatar' : 'storefront';

    if (!(fileEntry instanceof File)) {
      return { success: false, error: 'Choose an image file to upload.' };
    }

    const allowed = await consumeRateLimit('image-upload', user.id, RATE_LIMITS.imageUploadPerUser);
    if (!allowed) return { success: false, error: RATE_LIMIT_MESSAGE };

    const db = await createServerDbClient();
    const stored = await storeValidatedImage(db, user.id, fileEntry, `${kind}-`);
    if (!stored.ok) return { success: false, error: stored.error };

    return { success: true, data: { url: stored.url } };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'Failed to upload image.'),
    };
  }
}

