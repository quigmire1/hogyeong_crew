-- Apply before shipping the group weather-fairy UI.
-- Old weather rows have no reliable group hike link and are intentionally excluded.
ALTER TABLE public.hike_sessions
  ADD COLUMN IF NOT EXISTS group_hike_id uuid REFERENCES public.group_hikes(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS hike_sessions_group_hike_user_idx
  ON public.hike_sessions (group_hike_id, user_id, ended_at DESC)
  WHERE group_hike_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.get_group_weather_fairy_ranking(p_group_id uuid)
RETURNS TABLE (user_id uuid, fairy_index numeric, hike_count bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.group_members gm
    WHERE gm.group_id = p_group_id AND gm.user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Group membership required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH recorded AS (
    SELECT DISTINCT ON (hs.user_id, hs.group_hike_id)
      hs.user_id, hs.group_hike_id, hs.weather_score::numeric AS score
    FROM public.hike_sessions hs
    JOIN public.group_hikes gh
      ON gh.id = hs.group_hike_id AND gh.group_id = p_group_id AND gh.status = 'COMPLETED'
    JOIN public.group_hike_attendance a
      ON a.hike_id = gh.id AND a.user_id = hs.user_id AND a.participation_status = 'FINISHED'
    JOIN public.group_members active_member
      ON active_member.group_id = p_group_id AND active_member.user_id = hs.user_id
    WHERE hs.weather_score BETWEEN 0 AND 100
    ORDER BY hs.user_id, hs.group_hike_id, hs.ended_at DESC NULLS LAST, hs.started_at DESC
  ), group_average AS (
    SELECT avg(score) AS score FROM recorded
  ), per_member AS (
    SELECT r.user_id, avg(r.score) AS score, count(*) AS hikes
    FROM recorded r GROUP BY r.user_id
  )
  SELECT gm.user_id,
    CASE WHEN pm.hikes > 0 THEN
      round(greatest(0, least(100, pm.score - ga.score + 50)), 1)
    ELSE NULL END AS fairy_index,
    coalesce(pm.hikes, 0)::bigint AS hike_count
  FROM public.group_members gm
  CROSS JOIN group_average ga
  LEFT JOIN per_member pm ON pm.user_id = gm.user_id
  WHERE gm.group_id = p_group_id;
END;
$$;

REVOKE ALL ON FUNCTION public.get_group_weather_fairy_ranking(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_group_weather_fairy_ranking(uuid) TO authenticated;
