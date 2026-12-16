-- The current owner can hand a group to another existing member before leaving.
-- This does not remove the old owner's membership or alter historical hike creators.
CREATE OR REPLACE FUNCTION public.transfer_group_ownership(
  p_group_id uuid,
  p_new_owner_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_owner_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION '로그인이 필요합니다.';
  END IF;

  SELECT creator_id INTO v_owner_id
  FROM public.groups
  WHERE id = p_group_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION '그룹을 찾을 수 없습니다.';
  END IF;
  IF v_owner_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION '현재 그룹 소유자만 소유권을 넘길 수 있습니다.';
  END IF;
  IF p_new_owner_id IS NULL OR p_new_owner_id = v_owner_id THEN
    RAISE EXCEPTION '다른 그룹 멤버를 선택해 주세요.';
  END IF;

  PERFORM 1 FROM public.group_members
  WHERE group_id = p_group_id AND user_id = p_new_owner_id
  FOR KEY SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '새 소유자는 현재 그룹 멤버여야 합니다.';
  END IF;

  UPDATE public.groups
  SET creator_id = p_new_owner_id
  WHERE id = p_group_id;
END;
$$;

REVOKE ALL ON FUNCTION public.transfer_group_ownership(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transfer_group_ownership(uuid, uuid) TO authenticated;
