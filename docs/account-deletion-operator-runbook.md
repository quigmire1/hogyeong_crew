# 덩산 계정 삭제 요청 운영 절차

이 절차는 자동 삭제가 아니라 **운영자 수동 처리**다. 앱의 `내 정보 → 계정 삭제 요청`은 기존 `support_requests`에 `[계정 삭제 요청]` 글을 남긴다. 앱을 사용하지 못하면 공개 `https://quigmire1.github.io/delete-account/`에서 `quigmire1@gmail.com`으로 요청한다.

1. Supabase Dashboard에서 요청자의 Auth user ID를 찾는다. 이메일만 받았다면 계정 소유 확인을 먼저 한다. 비밀번호나 인증코드를 요구하지 않는다.
2. 삭제 대상 범위와 그룹 공동 산행 기록의 처리 방법을 사용자에게 확인한다. 함께 참여한 다른 사람의 기록까지 무조건 삭제하지 않는다.
3. 삭제 전에 DB의 `auth.users` 참조 외래키와 삭제 동작을 확인한다. SQL Editor의 **읽기 전용** 확인 쿼리:

```sql
SELECT conrelid::regclass AS table_name, conname,
       pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE contype = 'f' AND confrelid = 'auth.users'::regclass
ORDER BY 1, 2;
```

4. Supabase Storage `avatars`와 `photos` 버킷의 `<user-id>/` 경로에 저장된 객체를 목록으로 확인한다. Storage의 객체는 Auth 사용자 삭제만으로 지워진다고 가정하지 않는다. 삭제 요청에 포함된 사진을 Storage API/대시보드로 제거한다.
5. 그룹 소유·멤버십 및 세션·위치·사진·날씨 점수·푸시 토큰·지원 요청 등 DB 레코드의 FK·공동 데이터 영향을 확인한 뒤 삭제한다. **Auth 사용자를 맨 처음 지우지 않는다.** FK가 CASCADE라도 타인의 공동 기록에 미치는 영향을 먼저 검토한다.
6. Supabase Authentication → Users에서 대상 계정을 삭제한다. Storage 객체와 남은 식별 가능 DB 레코드가 없는지 재조회하고, 처리 완료를 요청자에게 회신한다. 법령상 보관 데이터가 있으면 근거·기간을 알린다.

운영 DB 관계 및 실제 삭제 시험을 마치기 전에는 계정 삭제가 자동으로 완결된다고 안내하지 않는다. 삭제 요청 접수와 삭제 완료는 별개다.
