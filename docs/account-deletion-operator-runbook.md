# 덩산 계정 삭제 요청 운영 절차

이 절차는 자동 삭제가 아니라 **운영자 수동 처리**다. 앱의 `내 정보 → 계정 삭제 요청`은 기존 `support_requests`에 `[계정 삭제 요청]` 글을 남긴다. 앱을 사용하지 못하면 공개 `https://quigmire1.github.io/delete-account/`에서 `quigmire1@gmail.com`으로 요청한다.

1. Supabase Dashboard에서 요청자의 Auth user ID를 찾는다. 이메일만 받았다면 계정 소유 확인을 먼저 한다. 비밀번호나 인증코드를 요구하지 않는다.
2. 삭제 대상 범위와 그룹 공동 산행 기록의 처리 방법을 사용자에게 확인한다. 함께 참여한 다른 사람의 기록까지 무조건 삭제하지 않는다.
   그룹을 만든 사용자는 삭제 전에 앱의 `그룹 → 해당 그룹 → 그룹 소유권 넘기기`에서 다른 **기존 멤버**를 지정할 수 있다. 소유권 이전은 그룹을 보존하지만 사용자의 그룹 멤버십과 본인이 만든 `group_hikes`의 `creator_id`를 자동으로 정리하지 않는다. 삭제 요청 자체는 이전 여부와 상관없이 접수한다.
3. 삭제 전에 DB의 `auth.users` 참조 외래키와 삭제 동작을 확인한다. 2026-12-16 운영 Supabase 프로젝트에서 **읽기 전용으로 확인한 결과**, `group_hike_attendance.user_id`, `group_hikes.creator_id`, `group_members.user_id`, `groups.creator_id`, `hike_sessions.user_id`는 `ON DELETE CASCADE`가 **없다**. 따라서 이 행이 남은 계정을 Auth에서 바로 삭제하면 FK 제약으로 실패할 수 있다. `profiles`, `app_profiles`, `app_push_tokens`는 Auth 삭제 시 cascade다. `support_requests`는 2026-12-17 마이그레이션 후 `ON DELETE SET NULL`이므로 계정 삭제 뒤에도 처리 기록이 남는다. 스키마 변경 가능성이 있으므로 처리 시점에 아래 쿼리를 다시 실행한다.

```sql
SELECT conrelid::regclass AS table_name, conname,
       pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE contype = 'f' AND confrelid = 'auth.users'::regclass
ORDER BY 1, 2;
```

4. Supabase Storage `avatars`와 `photos` 버킷의 `<user-id>/` 경로에 저장된 객체를 목록으로 확인한다. 2026-12-16에는 `avatars` 4개, `photos` 5개 객체가 있었고 모두 UUID 경로 접두어였다. 두 버킷 모두 `public=true`다. Storage의 객체는 Auth 사용자 삭제만으로 지워진다고 가정하지 않는다. 삭제 요청에 포함된 사진을 Storage API/대시보드로 제거한다. 공개 URL과 캐시가 남을 수 있는 범위도 안내한다.
5. `sessions`, `locations`, `photos`에는 `user_id` 열이 있으나 2026-12-16 운영 DB에서 `auth.users`로 향하는 FK가 **없었다**. 당시 총 23개 세션·2,458개 위치 행·5개 사진 행 중 사용자 없는 고아 행은 0개였다. 그러나 Auth 사용자를 삭제해도 자동 삭제되지 않을 수 있으므로 사용자별 행을 별도로 확인한다. `hike_sessions`와 새 `sessions`는 별도 테이블이다. 그룹 소유·멤버십 및 세션·위치·사진·날씨 점수·푸시 토큰·지원 요청 등 DB 레코드의 공동 데이터 영향을 확인한 뒤 처리한다. 특히 사용자가 만든 그룹·그룹 산행은 다른 회원이 사용 중일 수 있으므로 소유권 이전/기록 보존/그룹 삭제 정책을 먼저 결정한다. **Auth 사용자를 맨 처음 지우지 않는다.**
6. 대상자의 `support_requests`를 확인하고 요청 ID를 기록한다. 처리되지 않은 일반 문의는 먼저 처리한다. 계정 삭제 후 `user_id`는 NULL로 바뀌므로 삭제 요청 ID를 미리 확보한다.
7. Supabase Authentication → Users에서 대상 계정을 삭제한다. Storage 객체와 남은 식별 가능 DB 레코드가 없는지 재조회하고, 처리 완료를 요청자에게 회신한다. 법령상 별도 보관 데이터가 있으면 근거·기간을 알린다.
8. 삭제 완료를 확인한 뒤 미리 기록한 삭제 요청 ID의 `completed_at`을 **실제 완료 시각**으로 설정하고 `operator_read_at`도 확인한다. 일반 문의는 답변 등 처리가 끝났을 때 같은 방식으로 표시한다. `completed_at`이 비어 있으면 1년 뒤 자동 삭제 대상이 되지 않는다.

완료 표시 예시(요청 ID와 실제 완료 여부를 먼저 대조):

```sql
UPDATE public.support_requests
SET completed_at = now(), operator_read_at = COALESCE(operator_read_at, now())
WHERE id = '<request-uuid>' AND completed_at IS NULL;
```

## 문의·삭제 요청 처리 기록의 1년 보관

운영자 결정: 일반 문의와 계정 삭제 요청의 접수 내용·답변은 **처리 완료 후 1년** 보관한다. 운영 DB의 `support_requests.completed_at`은 운영자가 실제 완료 시점에 설정하며, 삭제된 계정의 `user_id`는 NULL로 전환된다. `deongsan-support-retention` pg_cron 작업은 매시간 17분에 `completed_at <= now() - interval '1 year'`인 행을 삭제한다. 2026-12-17 운영 DB에서 FK `ON DELETE SET NULL`과 cron 작업 `active=true`를 확인했다. 처리 완료로 표시하지 않은 기록은 자동 만료되지 않으므로 운영자가 누락을 점검해야 한다. 웹/이메일로 접수한 요청은 DB가 아니라 메일함에 남으므로, 메일도 같은 기준으로 별도 정리해야 한다. 계정·사진·경로 삭제 자체는 여전히 수동이며 실사용자 삭제 실험은 아직 하지 않았다.

운영 DB 관계 및 실제 삭제 시험을 마치기 전에는 계정 삭제가 자동으로 완결된다고 안내하지 않는다. 삭제 요청 접수와 삭제 완료는 별개다.
