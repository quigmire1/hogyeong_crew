-- Supabase pg_cron removes completed support/deletion requests after one year.
-- Runs hourly, so actual removal follows the anniversary within one hour.
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM cron.job WHERE jobname = 'deongsan-support-retention'
  ) THEN
    PERFORM cron.schedule(
      'deongsan-support-retention',
      '17 * * * *',
      'DELETE FROM public.support_requests WHERE completed_at IS NOT NULL AND completed_at <= now() - interval ''1 year'''
    );
  END IF;
END;
$$;
