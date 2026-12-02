/**
 * Database error helpers shared by repositories and server actions.
 *
 * Demo data is only for running without Supabase configured. Once a database is
 * connected, a failed query must never be papered over with fake stores and
 * listings: log it so it shows up in the server logs, and let the caller return
 * an empty result instead.
 */
export function logRepositoryError(scope: string, error: unknown): void {
  // PGRST116 is PostgREST's "no rows" from .single(): a normal not-found.
  if (isNoRowsError(error)) return;
  console.error(`[repository] ${scope} failed:`, error);
}

export function isNoRowsError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'PGRST116'
  );
}

/** Postgres SQLSTATE codes worth translating for end users. */
const USER_MESSAGES_BY_CODE: Record<string, string> = {
  '23505': 'That value is already taken. Please choose another.', // unique_violation
  '23503': 'A linked record no longer exists. Refresh and try again.', // foreign_key_violation
  '23514': 'Some details are not in an accepted format.', // check_violation
  '42501': 'You do not have permission to make that change.', // insufficient_privilege (RLS / guard triggers)
};

/**
 * Turn a database error into something safe to show a seller or visitor.
 *
 * Raw messages name tables, columns and constraints, which helps an attacker
 * map the schema. Log the real error server-side, return a generic message,
 * and only translate the few codes a user can act on.
 */
export function toUserFacingError(
  scope: string,
  error: unknown,
  fallback: string
): string {
  console.error(`[db] ${scope} failed:`, error);
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  return USER_MESSAGES_BY_CODE[code] ?? fallback;
}
