import test from 'node:test';
import assert from 'node:assert/strict';
import { CreateListingSchema } from '../src/schemas/listing.schema.ts';
import {
  ChangePasswordSchema,
  CreateSellerProfileSchema,
  UpdateSellerProfileSchema,
  UpdateStoreStatusSchema,
} from '../src/schemas/seller.schema.ts';
import { SubmitReportSchema } from '../src/schemas/report.schema.ts';

test('CreateListingSchema validates valid inputs and strips HTML', () => {
  const result = CreateListingSchema.safeParse({
    title: '<b>Crispy Fried Yam & Turkey</b>',
    description: '<script>alert(1)</script>Fresh and hot',
    price: 45,
    price_negotiable: false,
    category_id: 'c1000000-0000-0000-0000-000000000001',
    photos: [],
  });

  assert.ok(result.success);
  if (result.success) {
    assert.strictEqual(result.data.title, 'Crispy Fried Yam & Turkey');
    assert.strictEqual(result.data.description, 'alert(1)Fresh and hot');
  }
});

test('CreateListingSchema rejects invalid category uuid and negative prices', () => {
  const result = CreateListingSchema.safeParse({
    title: 'Test Item',
    price: -10,
    category_id: 'invalid-uuid',
  });

  assert.strictEqual(result.success, false);
});

test('CreateSellerProfileSchema validates storefront slug format and WhatsApp numbers', () => {
  const valid = CreateSellerProfileSchema.safeParse({
    store_name: "Ama's Kitchen",
    storefront_slug: 'amas-kitchen',
    hall_id: 'b1000000-0000-0000-0000-000000000001',
    whatsapp_number: '+233501234567',
    store_description: 'Student food joint',
  });
  assert.ok(valid.success);

  const invalidSlug = CreateSellerProfileSchema.safeParse({
    store_name: "Ama's Kitchen",
    storefront_slug: 'Ama Kitchen with spaces',
    hall_id: 'b1000000-0000-0000-0000-000000000001',
    whatsapp_number: '+233501234567',
  });
  assert.strictEqual(invalidSlug.success, false);

  const invalidPhone = CreateSellerProfileSchema.safeParse({
    store_name: "Ama's Kitchen",
    storefront_slug: 'amas-kitchen',
    hall_id: 'b1000000-0000-0000-0000-000000000001',
    whatsapp_number: '0501234567', // Missing country code
  });
  assert.strictEqual(invalidPhone.success, false);
});

test('SubmitReportSchema validates known report reasons', () => {
  const valid = SubmitReportSchema.safeParse({
    listing_id: '00000000-0000-0000-0000-000000000001',
    reason: 'already_sold',
    details: 'Seller messaged me saying it was finished.',
  });
  assert.ok(valid.success);

  const invalid = SubmitReportSchema.safeParse({
    listing_id: '00000000-0000-0000-0000-000000000001',
    reason: 'non_existent_reason',
  });
  assert.strictEqual(invalid.success, false);
});

test('UpdateStoreStatusSchema validates operating status and strips HTML from notes', () => {
  const valid = UpdateStoreStatusSchema.safeParse({
    store_status: 'PRE_ORDER',
    operating_hours_note: '<b>Next batch at 1:00 PM</b>',
    primary_pickup_spot: "Jean Nelson Porter's Lodge",
  });
  assert.ok(valid.success);
  if (valid.success) {
    assert.strictEqual(valid.data.operating_hours_note, 'Next batch at 1:00 PM');
  }

  const invalid = UpdateStoreStatusSchema.safeParse({
    store_status: 'INVALID_STATE',
  });
  assert.strictEqual(invalid.success, false);
});

test('UpdateSellerProfileSchema validates storefront and personal fields with Ghana phone normalization', () => {
  const valid = UpdateSellerProfileSchema.safeParse({
    store_name: '<b>Imara Kitchen</b>',
    storefront_slug: 'imara-kitchen',
    hall_id: '00000000-0000-0000-0000-000000000010',
    display_name: 'Jeremiah Wiafe',
    whatsapp_number: '0241234567',
    bio: '<p>Block C resident</p>',
    storefront_image_url: '',
  });
  assert.ok(valid.success);
  if (valid.success) {
    assert.strictEqual(valid.data.store_name, 'Imara Kitchen');
    assert.strictEqual(valid.data.whatsapp_number, '+233241234567');
    assert.strictEqual(valid.data.bio, 'Block C resident');
    assert.strictEqual(valid.data.storefront_image_url, null);
  }

  const invalidSlug = UpdateSellerProfileSchema.safeParse({
    storefront_slug: 'bad slug!',
  });
  assert.strictEqual(invalidSlug.success, false);
});

test('Seller image URLs must point at hosts next/image is configured for', () => {
  const unsplash = 'https://images.unsplash.com/photo-123';
  const foreign = 'https://evil.example.com/logo.png';

  assert.equal(UpdateSellerProfileSchema.safeParse({ avatar_url: unsplash }).success, true);
  assert.equal(UpdateSellerProfileSchema.safeParse({ storefront_image_url: '' }).success, true);
  assert.equal(UpdateSellerProfileSchema.safeParse({ storefront_image_url: null }).success, true);
  assert.equal(UpdateSellerProfileSchema.safeParse({ avatar_url: foreign }).success, false);
  assert.equal(UpdateSellerProfileSchema.safeParse({ storefront_image_url: foreign }).success, false);

  const base = {
    store_name: 'Akua Delights',
    storefront_slug: 'akua-delights',
    hall_id: '00000000-0000-4000-8000-000000000001',
    whatsapp_number: '+233501234567',
  };
  assert.equal(
    CreateSellerProfileSchema.safeParse({ ...base, storefront_image_url: foreign }).success,
    false
  );
  assert.equal(
    CreateSellerProfileSchema.safeParse({ ...base, storefront_image_url: unsplash }).success,
    true
  );
});

test('ChangePasswordSchema validates strong password rules and matching confirmation', () => {
  assert.ok(
    ChangePasswordSchema.safeParse({
      newPassword: 'StrongPassword1!',
      confirmPassword: 'StrongPassword1!',
    }).success
  );

  // Too short
  assert.strictEqual(
    ChangePasswordSchema.safeParse({
      newPassword: 'Ab1!',
      confirmPassword: 'Ab1!',
    }).success,
    false
  );

  // Missing symbol
  assert.strictEqual(
    ChangePasswordSchema.safeParse({
      newPassword: 'StrongPassword1',
      confirmPassword: 'StrongPassword1',
    }).success,
    false
  );

  // Missing uppercase
  assert.strictEqual(
    ChangePasswordSchema.safeParse({
      newPassword: 'strongpassword1!',
      confirmPassword: 'strongpassword1!',
    }).success,
    false
  );

  // Missing number
  assert.strictEqual(
    ChangePasswordSchema.safeParse({
      newPassword: 'StrongPassword!',
      confirmPassword: 'StrongPassword!',
    }).success,
    false
  );

  // Mismatch
  assert.strictEqual(
    ChangePasswordSchema.safeParse({
      newPassword: 'StrongPassword1!',
      confirmPassword: 'DifferentPassword1!',
    }).success,
    false
  );
});
