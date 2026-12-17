-- Retain completed support/deletion-request records for one year even when
-- the related Auth account is removed. Operators set completed_at only after
-- the request is actually closed; a separate scheduled cleanup is required.
ALTER TABLE public.support_requests
  ADD COLUMN IF NOT EXISTS completed_at timestamptz;

ALTER TABLE public.support_requests
  ALTER COLUMN user_id DROP NOT NULL;

ALTER TABLE public.support_requests
  DROP CONSTRAINT IF EXISTS support_requests_user_id_fkey;

ALTER TABLE public.support_requests
  ADD CONSTRAINT support_requests_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS support_requests_completed_at_idx
  ON public.support_requests (completed_at)
  WHERE completed_at IS NOT NULL;

COMMENT ON COLUMN public.support_requests.completed_at IS
  'Operator-confirmed completion time. Delete this record one year after completion.';
