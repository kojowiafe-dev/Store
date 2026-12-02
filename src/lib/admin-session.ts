import type { AdminRole } from '@/types/database.types';

export const ADMIN_SESSION_COOKIE = 'campus_admin_session';

export interface AdminSessionPayload {
  email: string;
  role: AdminRole;
  exp: number;
}

const DEFAULT_INTERIM_ADMIN_EMAIL = 'admin@campusstore.ug';
const DEFAULT_INTERIM_ADMIN_PASSWORD = 'CampusAdmin#2026';
const DEFAULT_SESSION_SECRET = 'campus-store-interim-admin-secret-2026';

type EnvLike = Record<string, string | undefined>;

export function getInterimAdminCredentials(env: EnvLike = process.env) {
  const isProd = env.NODE_ENV === 'production';
  const configuredPassword = env.ADMIN_PORTAL_PASSWORD?.trim();
  const disabled = env.DISABLE_INTERIM_ADMIN_LOGIN === 'true';

  const enabled = isProd
    ? !disabled &&
      Boolean(configuredPassword) &&
      configuredPassword!.length >= 10 &&
      configuredPassword !== DEFAULT_INTERIM_ADMIN_PASSWORD
    : !disabled;

  return {
    email: (env.ADMIN_PORTAL_EMAIL ?? DEFAULT_INTERIM_ADMIN_EMAIL)
      .trim()
      .toLowerCase(),
    password: configuredPassword || (isProd ? '' : DEFAULT_INTERIM_ADMIN_PASSWORD),
    enabled,
  };
}

function constantTimeStringEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function verifyInterimAdminCredentials(
  email: string,
  password: string,
  env: EnvLike = process.env
): boolean {
  const creds = getInterimAdminCredentials(env);
  if (!creds.enabled || !creds.password) return false;
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) return false;
  return (
    constantTimeStringEqual(normalizedEmail, creds.email) &&
    constantTimeStringEqual(password, creds.password)
  );
}

function getAdminSessionSecret(): string {
  const configured =
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (configured) return configured;

  // The default secret is public (it lives in this repo), so anyone could forge
  // a super-admin cookie with it. Only allow it for local development.
  if (process.env.NODE_ENV === 'production') {
    throw new Error('ADMIN_SESSION_SECRET must be configured in production.');
  }
  return DEFAULT_SESSION_SECRET;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (padded.length % 4)) % 4;
  const base64 = padded + '='.repeat(padLength);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function signValue(payloadSegment: string): Promise<string> {
  const secret = getAdminSessionSecret();
  if (!secret) {
    throw new Error('ADMIN_SESSION_SECRET is not configured in production.');
  }
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadSegment));
  return bytesToBase64Url(new Uint8Array(signature));
}

export async function createAdminSessionToken(
  email: string,
  ttlSeconds = 60 * 60 * 24 * 7,
  role: AdminRole = 'super_admin'
): Promise<string> {
  const payload: AdminSessionPayload = {
    email: email.trim().toLowerCase(),
    role,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encodedPayload = bytesToBase64Url(
    new TextEncoder().encode(JSON.stringify(payload))
  );
  const sig = await signValue(encodedPayload);
  return `${encodedPayload}.${sig}`;
}

export async function verifyAdminSessionToken(
  token?: string | null
): Promise<AdminSessionPayload | null> {
  if (!token) return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const encodedPayload = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!encodedPayload || !providedSig) return null;

  try {
    const expectedSig = await signValue(encodedPayload);
    if (!constantTimeStringEqual(providedSig, expectedSig)) {
      return null;
    }

    const json = new TextDecoder().decode(base64UrlToBytes(encodedPayload));
    const parsed = JSON.parse(json) as Partial<AdminSessionPayload>;
    if (
      typeof parsed.email !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return {
      email: parsed.email,
      role: parsed.role === 'admin' ? 'admin' : 'super_admin',
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}
