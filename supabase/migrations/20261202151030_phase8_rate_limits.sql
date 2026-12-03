-- Phase 8: shared rate limiting for public-facing actions (login, registration,
-- password reset, reports, UG student verification emails).
--
-- Vercel runs many short-lived server instances, so an in-memory counter is not
-- enough on its own. This fixed-window counter lives in Postgres and is only
-- reachable through the service role.

CREATE TABLE IF NOT EXISTS public.rate_limit_hits (
  key          TEXT        PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  hits         INTEGER     NOT NULL DEFAULT 0
);

-- RLS on with no policies: anon/authenticated roles can never read or write it.
ALTER TABLE public.rate_limit_hits ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS rate_limit_hits_window_start_idx
  ON public.rate_limit_hits (window_start);

-- Atomically records one hit for p_key and returns TRUE while the caller is
-- still within p_limit hits for the current p_window_seconds window.
CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_key            TEXT,
  p_limit          INTEGER,
  p_window_seconds INTEGER
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hits INTEGER;
BEGIN
  INSERT INTO public.rate_limit_hits AS r (key, window_start, hits)
  VALUES (p_key, now(), 1)
  ON CONFLICT (key) DO UPDATE SET
    hits = CASE
      WHEN r.window_start < now() - make_interval(secs => p_window_seconds) THEN 1
      ELSE r.hits + 1
    END,
    window_start = CASE
      WHEN r.window_start < now() - make_interval(secs => p_window_seconds) THEN now()
      ELSE r.window_start
    END
  RETURNING hits INTO v_hits;

  RETURN v_hits <= p_limit;
END;
$$;

-- Removes counters whose window ended more than a day ago (called by the daily cron).
CREATE OR REPLACE FUNCTION public.purge_stale_rate_limits()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  DELETE FROM public.rate_limit_hits WHERE window_start < now() - INTERVAL '1 day';
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.purge_stale_rate_limits() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.purge_stale_rate_limits() TO service_role;
