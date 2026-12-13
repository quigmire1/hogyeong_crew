-- Run in Supabase SQL Editor before distributing the support-request app build.
-- Dashboard/SQL Editor (service role) writes operator replies and read timestamps.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.app_operators (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.support_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message text NOT NULL CHECK (char_length(btrim(message)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  operator_read_at timestamptz,
  reply text CHECK (reply IS NULL OR char_length(btrim(reply)) BETWEEN 1 AND 4000),
  replied_at timestamptz,
  user_read_at timestamptz
);

CREATE INDEX IF NOT EXISTS support_requests_user_created_idx
  ON public.support_requests (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS support_requests_operator_unread_idx
  ON public.support_requests (created_at DESC) WHERE operator_read_at IS NULL;

ALTER TABLE public.app_operators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.app_operators FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.support_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.support_requests TO authenticated;
GRANT INSERT (user_id, message) ON public.support_requests TO authenticated;

CREATE OR REPLACE FUNCTION public.is_support_operator()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.app_operators WHERE user_id = auth.uid()
  );
$$;
REVOKE ALL ON FUNCTION public.is_support_operator() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_support_operator() TO authenticated;

DROP POLICY IF EXISTS support_requests_read ON public.support_requests;
CREATE POLICY support_requests_read ON public.support_requests
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_support_operator());

DROP POLICY IF EXISTS support_requests_create ON public.support_requests;
CREATE POLICY support_requests_create ON public.support_requests
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND reply IS NULL
    AND replied_at IS NULL AND user_read_at IS NULL AND operator_read_at IS NULL);

DROP POLICY IF EXISTS support_requests_mark_reply_read ON public.support_requests;

CREATE OR REPLACE FUNCTION public.support_reply_timestamps()
RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  IF NEW.reply IS DISTINCT FROM OLD.reply THEN
    NEW.replied_at := CASE WHEN NEW.reply IS NULL THEN NULL ELSE now() END;
    NEW.operator_read_at := COALESCE(NEW.operator_read_at, now());
    NEW.user_read_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS support_reply_timestamps_trigger ON public.support_requests;
CREATE TRIGGER support_reply_timestamps_trigger
  BEFORE UPDATE ON public.support_requests
  FOR EACH ROW EXECUTE FUNCTION public.support_reply_timestamps();
REVOKE ALL ON FUNCTION public.support_reply_timestamps() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_support_unread_counts()
RETURNS jsonb
LANGUAGE sql STABLE SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'user_unread', (
      SELECT count(*) FROM public.support_requests
      WHERE user_id = auth.uid() AND reply IS NOT NULL AND user_read_at IS NULL
    ),
    'operator_unread', CASE WHEN public.is_support_operator() THEN (
      SELECT count(*) FROM public.support_requests WHERE operator_read_at IS NULL
    ) ELSE 0 END
  );
$$;
REVOKE ALL ON FUNCTION public.get_support_unread_counts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_support_unread_counts() TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_support_reply_read(
  p_request_id uuid,
  p_replied_at timestamptz
)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  UPDATE public.support_requests
  SET user_read_at = now()
  WHERE id = p_request_id
    AND user_id = auth.uid()
    AND reply IS NOT NULL
    AND replied_at = p_replied_at;
  RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION public.mark_support_reply_read(uuid, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_support_reply_read(uuid, timestamptz) TO authenticated;

-- One-time operator setup, after confirming the operator's Auth user ID:
-- SELECT id, email FROM auth.users WHERE email = '<operator-app-login-email>';
-- INSERT INTO public.app_operators (user_id) VALUES ('<operator-auth-user-uuid>');
-- In Table Editor, editing `reply` stamps `replied_at` and clears the request's
-- operator-unread badge automatically. To mark a request read without replying,
-- set its `operator_read_at` cell to the current timestamp in Table Editor.
-- Or: UPDATE public.support_requests SET operator_read_at = now() WHERE id = '<request-id>';
