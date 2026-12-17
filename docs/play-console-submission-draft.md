# 덩산 Play Console 공개 준비 초안 (2026-12-16)

## 2026-12-17 내부 테스트 1.0.5 개인정보 점검

심사용 계정으로 테스트폰을 전환하자 1.0.4에서 이전 계정의 로컬 산행 23건·사진 5장이 표시되는 계정 간 데이터 노출을 발견했다. 앱의 공유 SQLite 파일을 사용자별 파일로 분리하고 로그인 전환·백그라운드 위치 기록·동기화 중 전환을 보호한 1.0.5(versionCode 6)를 내부 테스트에 게시했다. 테스트폰에 Play판 1.0.5를 설치해 심사용 계정에서 산행·사진이 0건으로 보이는 것을 확인했다. 기존 공유 DB는 삭제하지 않았고, 전환 전 원래 계정에서 클라우드 동기화 완료 메시지를 확인했다. 다만 원래 계정으로 재로그인해 복원한 결과와 다른 테스터의 미동기화 로컬 데이터 처리까지 검증한 것은 아니다. 이 부분은 공개 릴리스 전 해결해야 한다.

심사용 계정으로 `Deongsan Demo` 그룹을 생성하고 홈·그룹 화면 원본을 로컬 `scratch/store-assets-private/`에 촬영했다. 9:16 화면은 테스트폰 표시 크기를 임시 변경하여 실제 앱에서 다시 촬영했으며 원래 크기로 복구했다. 정확한 현재 위치가 노출되는 트래킹 지도와 개인 계정의 기존 캡처는 스토어 이미지로 사용하지 않는다. 아직 이미지를 Play Console에 업로드하지 않았다.

**상태 (2026-12-17):** 내부 테스트 1.0.5만 배포. 이 문서는 콘솔 신고·심사 제출 승인이 아니다. Play Console 대시보드에서 앱 설정 **9/11 완료**, 비공개 테스트 참여자 0명 및 12명/14일 요건을 확인했다. 개인정보처리방침 URL, 광고 없음, 정부 앱 아님, 금융 기능 없음, 건강 기능 중 `Activity and fitness`, 앱 카테고리 `Health & fitness`를 저장했다. 공개 연락처 이메일 `quigmire1@gmail.com`을 저장·게시했다. 스토어 표시명 `덩산`, 짧은/긴 설명은 **초안으로 저장**했으나 필수 이미지가 없어 등록정보 항목은 미완료다. Publishing overview의 심사 제출은 하지 않았다.

## 스토어 등록정보 문안

- 표시 이름 제안: `덩산` (현재 Play Console에는 `호경크루`/임시 패키지명 표시. 최종 이름은 운영자 확인)
- 간단한 설명 제안: `산행 경로를 기록하고 그룹과 함께하는 등산 앱`
- 자세한 설명 제안:

> 덩산은 내 산행을 기록하고 그룹 멤버와 함께 일정을 만드는 앱입니다.
>
> • 산행 중 GPS 이동 경로, 시간, 거리와 고도를 기록합니다. 화면을 끄거나 다른 앱을 사용해도 기록을 이어가려면 백그라운드 위치 권한이 필요합니다. 산행을 종료하면 기록이 멈춥니다.
> • 산행 사진을 기록에 남기고, 원할 때 기록을 클라우드에 동기화할 수 있습니다.
> • 그룹을 만들고 초대 링크 또는 코드로 멤버를 초대하며 그룹 산행 일정을 관리할 수 있습니다.
> • 현재 위치의 날씨와 덩산 안전 지수를 참고할 수 있습니다. 지수는 산행 안전을 보장하지 않으므로 현장 상황과 공식 기상·안전 정보를 함께 확인하세요.
>
> 이메일 또는 카카오 계정으로 로그인할 수 있습니다. 계정 삭제 요청은 앱의 ‘내 정보’에서 접수하거나 웹 안내 페이지에서 보낼 수 있습니다.

이 문안은 기능 설명 초안이다. 스토어 이미지와 문구는 최종 실기기 화면·운영자 승인을 거쳐 등록한다. 다른 사람의 프로필·경로·정확한 위치가 담긴 테스트폰 화면을 그대로 스토어 이미지로 쓰지 않는다.

## 콘솔 항목별 입력 전 확인

1. **Privacy policy:** 공개 URL을 콘솔에 저장함. 다만 현재 웹 방침의 처리자 표기가 `덩산 운영자`로 포괄적이며 법적 이름, 저장 지역·보존 기간·위탁/국외 이전을 운영자가 확정해야 한다.
2. **Sign-in details / App access:** 이메일/비밀번호 및 카카오 로그인 가능. 심사용 테스트 계정이 필요할 수 있다. 기존 개인 계정의 비밀번호를 제출하지 않는다.
3. **Ads:** 앱 의존성·소스에 광고 SDK가 확인되지 않아 콘솔에 `No`를 저장했다. 이후 광고를 넣으면 신고를 갱신한다.
4. **Content rating:** 운영자 승인으로 IARC 약관에 동의하고 사용자 생성 콘텐츠·초대 멤버 교류·온라인 콘텐츠를 신고했다. 지역별 결과는 ESRB Everyone/한국 3+다. 이는 대상 연령 설정과 다르며 아직 심사 제출 전이다.
5. **Target audience:** 운영자 결정에 따라 13–15세, 16–17세, 18세 이상을 선택하고 13세 미만은 제외했다. 이 설정만으로 앱 내에서 미성년 가입이 기술적으로 차단되지는 않는다.
6. **Data safety:** 콘솔 2단계에서 수집 Yes, 전송 암호화 Yes, 가입 방식 이메일/비밀번호·OAuth, 앱 밖 계정 삭제 URL을 초안 저장했다. 데이터 유형·사용 목적·공유 범위는 아직 제출 전이다. 이메일·이름·인증 식별값, 정확한/대략적 위치와 경로, 사진, 그룹/산행 활동, 문의 내용, 푸시 토큰의 수집·전송·공유 여부를 SDK/서버 기준으로 확인한다. Supabase Storage의 사진·프로필 이미지는 공개 URL이 사용된다. 암호화, 삭제 요청, 선택/필수, 보존·공유 범위를 확인하기 전 답안을 제출하지 않는다.
7. **Government apps:** 정부 기관 제작 앱이 아니므로 콘솔에 `No`를 저장했다.
8. **Financial features:** 금융 기능이 없으므로 콘솔에 `My app doesn't provide any financial features`를 저장했다.
9. **Health:** 산행 경로·활동 기록에 맞춰 `Activity and fitness`를 저장했다.
10. **App category/contact:** 콘솔 카테고리 `Health & fitness` 및 공개 이메일 `quigmire1@gmail.com`을 저장했다. 전화번호·웹사이트는 비워 두었다.
11. **Store Listing:** 위 문안은 콘솔 초안으로 저장했다. 앱 아이콘(512×512 PNG/JPEG, 최대 1 MB), 피처 그래픽(1024×500 PNG/JPEG, 최대 15 MB), 실제 앱의 휴대폰 스크린샷 2–8장(16:9 또는 9:16, 각 변 320–3840 px, 각 8 MB 이하)이 필요하다. 개인 정보가 없는 실제 앱 화면을 촬영하고 현지화 범위를 결정한다.

## 백그라운드 위치 권한 심사

핵심 기능은 사용자가 명시적으로 시작한 산행의 이동 경로 기록이다. 앱이 백그라운드에 있거나 화면이 꺼져도 기록을 유지해야 하며 종료 시 중단된다. 1.0.3 실기기에서 시작 전 별도 고지 표시와 취소 시 미시작을 확인했다. **권한 허용 후 백그라운드 경로 기록/종료는 아직 검증 전**이다. 신고 문안과 시연 영상은 실제 기기에서 허용→기록→종료까지 재현한 뒤 확정한다. 위치·알림·사진에 실제 사용자의 식별 정보가 보이지 않도록 촬영한다.

## 계정 삭제 검증의 남은 증거

앱 버튼은 `support_requests`에 삭제 *요청*을 남기며 자동 삭제가 아니다. 2026-12-16 운영 Supabase Dashboard에서 읽기 전용으로 FK와 Storage를 확인했다. `groups.creator_id`, `group_hikes.creator_id`, `group_members.user_id`, `group_hike_attendance.user_id`, `hike_sessions.user_id`에는 Auth 삭제 cascade가 없고, `sessions`·`locations`·`photos`의 `user_id`에는 Auth FK 자체가 없다. 따라서 Auth 사용자만 삭제하면 실패하거나 데이터가 남을 수 있다. `avatars`와 `photos` Storage 버킷은 모두 공개 버킷이고, 객체는 각각 4개·5개이며 모두 UUID 경로 접두어였다. 실제 계정의 삭제 순서와 공동 기록 처리는 아직 시험·승인되지 않았다. 일반 문의·삭제 요청 처리 기록은 사용자 결정에 따라 완료 후 1년 보관한다. 2026-12-17 운영 DB에 `support_requests.user_id ON DELETE SET NULL`, `completed_at`, 매시간 기한 경과 기록을 삭제하는 pg_cron 작업을 적용·재조회했다. 다만 운영자가 완료 시각을 직접 표시해야 하고, 웹에서 보낸 이메일 요청은 별도 메일함 정리가 필요하다. 아래 쿼리를 처리 시점에 다시 실행하고, 실제 사용자 계정을 시험 삭제하지 않는다.

```sql
SELECT conrelid::regclass AS table_name, conname,
       pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE contype = 'f' AND confrelid = 'auth.users'::regclass
ORDER BY 1, 2;

SELECT table_schema, table_name, column_name
FROM information_schema.columns
WHERE column_name IN ('user_id', 'creator_id', 'owner_id')
  AND table_schema IN ('public', 'storage')
ORDER BY table_schema, table_name, column_name;

SELECT bucket_id, split_part(name, '/', 1) AS first_path_segment, count(*) AS object_count
FROM storage.objects
WHERE bucket_id IN ('avatars', 'photos')
GROUP BY bucket_id, split_part(name, '/', 1)
ORDER BY bucket_id, object_count DESC
LIMIT 30;
```

마지막 쿼리는 사용자 ID가 노출될 수 있으므로 결과를 공개 문서·채팅에 붙이지 않는다. 별도 테스트 계정으로 삭제 절차와 잔존 데이터 점검을 수행해야 한다. 처리자 법적 명칭, 데이터 보존 및 공동 기록 처리 원칙은 운영자가 결정해야 한다. Supabase 프로젝트의 Primary Database 지역은 대시보드에서 `Northeast Asia (Seoul) / ap-northeast-2`로 확인했다. 다른 서비스의 저장·처리 지역까지 이로부터 추정하지 않는다.

## 출시 경로

앱 설정 완료 → 비공개 테스트 국가/테스터/릴리스 설정 및 Google 심사 → 12명 이상 실제 참여 14일 → 프로덕션 접근 신청 → 승인 후 공개 릴리스 심사. 기존 **내부 테스트** 참여자는 비공개 테스트 참여자 0명에 자동 산입되지 않는다. 공개 릴리스나 심사 제출 전 최종 운영자 승인을 받는다.
