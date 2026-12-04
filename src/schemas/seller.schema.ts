import { z } from 'zod';
import { isAllowedListingImagePath } from '../lib/storage-url.ts';

const stripHtml = (val: string) => val.replace(/<[^>]*>/g, '').trim();

export function normalizeGhanaWhatsapp(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, '').trim();
  if (/^0\d{9}$/.test(cleaned)) {
    return `+233${cleaned.slice(1)}`;
  }
  if (/^233\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  return cleaned;
}

// Images render through next/image, which throws on hosts missing from
// next.config.ts, so only accept absolute URLs on hosts we serve images from.
const hostedImageUrl = z
  .string()
  .trim()
  .url('Enter a valid image URL.')
  .refine(isAllowedListingImagePath, 'Please upload the image instead of linking to it.');

const optionalUrlOrNull = z
  .union([hostedImageUrl, z.literal(''), z.null()])
  .transform((val) => (val === '' ? null : val))
  .optional();

export const CreateSellerProfileSchema = z.object({
  store_name: z
    .string()
    .min(2, 'Store name must be at least 2 characters.')
    .max(60, 'Store name cannot exceed 60 characters.')
    .transform(stripHtml),
  storefront_slug: z
    .string()
    .min(2, 'Storefront slug must be at least 2 characters.')
    .max(60, 'Storefront slug cannot exceed 60 characters.')
    .regex(
      /^[a-z0-9]+(-[a-z0-9]+)*$/,
      'Slug must consist only of lowercase letters, numbers, and hyphens (e.g. akua-delights).'
    ),
  hall_id: z.guid('Please select a valid campus hall.'),
  whatsapp_number: z
    .string()
    .regex(
      /^\+[1-9]\d{7,14}$/,
      'WhatsApp number must be in international E.164 format (e.g. +233501234567).'
    ),
  store_description: z
    .string()
    .max(500, 'Description cannot exceed 500 characters.')
    .transform(stripHtml)
    .optional(),
  storefront_image_url: hostedImageUrl.optional(),
});

export const StoreOperatingStatusSchema = z.enum(['OPEN_NOW', 'PRE_ORDER', 'CLOSED']);

export const UpdateSellerProfileSchema = z
  .object({
    // Storefront fields (public.seller_profiles)
    store_name: z
      .string()
      .transform(stripHtml)
      .pipe(
        z
          .string()
          .min(2, 'Store name must be at least 2 characters.')
          .max(60, 'Store name cannot exceed 60 characters.')
      ),
    storefront_slug: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(
        z
          .string()
          .min(2, 'Storefront URL handle must be at least 2 characters.')
          .max(60, 'Storefront URL handle cannot exceed 60 characters.')
          .regex(
            /^[a-z0-9]+(-[a-z0-9]+)*$/,
            'Store URL handle may only contain lowercase letters, numbers, and hyphens.'
          )
      ),
    hall_id: z.guid('Please select a valid campus hall.'),
    store_description: z
      .string()
      .max(500, 'Store description cannot exceed 500 characters.')
      .transform(stripHtml)
      .nullable(),
    storefront_image_url: optionalUrlOrNull,
    store_status: StoreOperatingStatusSchema,
    operating_hours_note: z
      .string()
      .max(120, 'Status note cannot exceed 120 characters.')
      .transform(stripHtml)
      .nullable(),
    primary_pickup_spot: z
      .string()
      .max(120, 'Pickup spot cannot exceed 120 characters.')
      .transform(stripHtml)
      .nullable(),

    // Personal seller profile fields (public.profiles)
    display_name: z
      .string()
      .transform(stripHtml)
      .pipe(
        z
          .string()
          .min(2, 'Display name must be at least 2 characters.')
          .max(60, 'Display name cannot exceed 60 characters.')
      ),
    whatsapp_number: z
      .string()
      .transform(normalizeGhanaWhatsapp)
      .pipe(
        z
          .string()
          .regex(
            /^\+[1-9]\d{7,14}$/,
            'Enter a valid Ghana WhatsApp number (e.g. 0501234567 or +233501234567).'
          )
      ),
    bio: z
      .string()
      .max(300, 'Personal bio cannot exceed 300 characters.')
      .transform(stripHtml)
      .nullable(),
    avatar_url: optionalUrlOrNull,
  })
  .partial();

export const ChangePasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters long.')
      .max(72, 'Password cannot exceed 72 characters.')
      .regex(/[a-z]/, 'Password must include at least one lowercase letter.')
      .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
      .regex(/\d/, 'Password must include at least one number.')
      .regex(/[^A-Za-z0-9]/, 'Password must include at least one symbol (e.g. !, @, #, $).'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const UpdateStoreStatusSchema = z.object({
  store_status: StoreOperatingStatusSchema,
  operating_hours_note: z
    .string()
    .max(120, 'Status note cannot exceed 120 characters.')
    .transform(stripHtml)
    .nullable()
    .optional(),
  primary_pickup_spot: z
    .string()
    .max(120, 'Pickup spot cannot exceed 120 characters.')
    .transform(stripHtml)
    .nullable()
    .optional(),
});

export type CreateSellerProfileInput = z.infer<typeof CreateSellerProfileSchema>;
export type UpdateSellerProfileInput = z.infer<typeof UpdateSellerProfileSchema>;
export type UpdateStoreStatusInput = z.infer<typeof UpdateStoreStatusSchema>;
export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;
