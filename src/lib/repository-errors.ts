/**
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
