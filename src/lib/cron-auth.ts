export interface CronAuthCheckInput {
  authHeader: string | null;
  cronSecret: string | undefined;
  isProduction: boolean;
}

export interface CronAuthCheckResult {
  allowed: boolean;
  status?: 401 | 500;
  error?: string;
}

export function validateCronAuthorization({
  authHeader,
  cronSecret,
  isProduction,
}: CronAuthCheckInput): CronAuthCheckResult {
  const trimmedSecret = cronSecret?.trim();

  if (isProduction && !trimmedSecret) {
    return {
      allowed: false,
      status: 500,
      error: 'CRON_SECRET is not configured in production.',
    };
  }

  if (
    trimmedSecret &&
    !constantTimeEqual(authHeader ?? '', `Bearer ${trimmedSecret}`)
  ) {
    return {
      allowed: false,
      status: 401,
      error: 'Unauthorized.',
    };
  }

  return { allowed: true };
}

/**
 * Compare secrets in time that doesn't depend on where the first mismatch is.
 * A plain `!==` returns as soon as a character differs, and over many requests
 * an attacker can measure that to recover a secret one character at a time.
 */
function constantTimeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < b.length; i += 1) {
    diff |= (a.charCodeAt(i) || 0) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
