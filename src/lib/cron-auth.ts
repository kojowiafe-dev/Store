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

  if (trimmedSecret && authHeader !== `Bearer ${trimmedSecret}`) {
    return {
      allowed: false,
      status: 401,
      error: 'Unauthorized.',
    };
  }

  return { allowed: true };
}
