-- App-owned profile values are separate from OAuth provider metadata.
-- Apply before distributing the client that reads public.app_profiles.
CREATE TABLE IF NOT EXISTS public.app_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 50),
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.app_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.app_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.app_profiles TO authenticated;
GRANT INSERT (user_id, display_name, avatar_url) ON public.app_profiles TO authenticated;
GRANT UPDATE (display_name, avatar_url, updated_at) ON public.app_profiles TO authenticated;

DROP POLICY IF EXISTS app_profiles_group_read ON public.app_profiles;
CREATE POLICY app_profiles_group_read ON public.app_profiles
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM public.group_members member
      JOIN public.group_members viewer ON viewer.group_id = member.group_id
      WHERE member.user_id = app_profiles.user_id AND viewer.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS app_profiles_self_insert ON public.app_profiles;
CREATE POLICY app_profiles_self_insert ON public.app_profiles
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS app_profiles_self_update ON public.app_profiles;
CREATE POLICY app_profiles_self_update ON public.app_profiles
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
