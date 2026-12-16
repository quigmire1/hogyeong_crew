# 덩산 Google Play 준비

## 맥북 빌드

- Play 업로드 키: `~/.config/hogyeong-crew/play-upload.p12` (Git 밖, 소유자만 읽기)
- 비밀번호: macOS 로그인 키체인 항목 `com.quigmire1.hogyeongcrew.play-upload`
- 빌드: `npm run build:play:android`
- 결과: `builds/hogyeong-crew-play-release.aab` (Git 무시)
- 앱 ID: `com.quigmire1.hogyeongcrew`
- 최초 빌드 버전: `versionCode 1`, `versionName 1.0.0`, `targetSdkVersion 36`

빌드 스크립트는 Expo prebuild 후 *Play AAB에만* 업로드 키를 적용한다. 기존 Firebase 테스트 APK는 디버그 키 서명을 유지한다. 버전 업데이트 때는 `versionCode`를 반드시 증가시키고 빌드·서명을 다시 확인한다.

## 키 보관

키스토어 파일과 키체인 비밀번호를 **각각 안전하게 백업**한다. 이 두 가지를 Git, `.env`, 메신저, 공개 파일에 넣지 않는다. 키스토어를 임의로 새로 만들면 기존 Play 앱의 업데이트에 사용할 수 없다. 이 키는 *업로드 키*이며, Play App Signing의 *앱 서명 키*와 다르다.

## Play Developer API 연결

- Cloud 프로젝트 `deongsan-ec7fc`에서 Android Publisher API를 활성화했다.
- 전용 서비스 계정: `hogyeong-play-internal@deongsan-ec7fc.iam.gserviceaccount.com` (Cloud 프로젝트 IAM 역할 없음).
- 자격증명: `~/.config/hogyeong-crew/play-api-service-account.json` (Git 밖, 파일 권한 600). 키 JSON은 Git·메신저·빌드 산출물에 넣지 않는다.
- Play Console → 사용자 및 권한에서 이 서비스 계정에 **호경크루 앱 한정** `View app information (read only)` 및 `Release apps to testing tracks`만 부여한다. 계정 전체 권한·프로덕션 출시 권한은 부여하지 않는다.
- 연결 확인: `npm run check:play:api`. OAuth 토큰을 얻고 임시 edit에서 내부 테스트 트랙을 읽은 다음 edit을 삭제한다. 데이터나 출시 상태는 변경하지 않는다.
- 현재 Play Console의 **이메일 테스터 목록 추가는 Android Publisher API의 Testers 리소스에서 지원하지 않는다**. 해당 API는 Google Groups만 지원한다. 현재 이메일 목록을 계속 쓰면 테스터 추가는 콘솔에서 수행해야 한다. 향후 Google Groups로 전환하면 별도 자동화 검토가 가능하다.

API 연결만으로 버전이 자동 배포되지는 않는다. 새 버전마다 `versionCode` 증가, AAB 빌드·서명 확인, 내부 테스트 트랙 출시 작업이 필요하다.

## Play Console에서 할 일

1. 계정 소유자가 맥북 브라우저로 Play Console에 로그인해 새 앱을 생성하고 패키지명·앱 이름을 확인한다.
2. Play App Signing을 설정하고 위 AAB를 테스트 트랙에 업로드한다. 첫 업로드 전에는 배포·게시를 누르지 않는다.
3. Play가 발급하는 **앱 서명 인증서**의 지문/키 해시를 확인해 필요한 Kakao 로그인, Google Maps, Firebase 등 공급자 설정에 등록한다. 업로드 인증서 지문과 혼동하지 않는다.
4. 스토어 문구·스크린샷·아이콘, 개인정보처리방침, 데이터 보안·앱 접근·권한(위치/백그라운드 위치 등) 신고를 실제 동작에 맞게 작성한다.
5. 내부/비공개 테스트에서 Play 설치본의 로그인·지도·위치 기록·알림을 검증한 뒤 공개 배포 여부를 결정한다.

주의: 현재 Firebase 테스트 APK는 디버그 인증서로 서명되었다. Play 설치본은 다른 인증서로 서명되므로 같은 기기에서 그대로 덮어 설치할 수 없다. 기존 앱의 **로컬 기록 백업·복원 확인 후** 테스트 APK를 제거해야 한다. 앱 삭제는 로컬 데이터를 지울 수 있다.

## Play 설치본 Kakao 지도 인증

2026-12-16 Play Console의 **Protected with Play → Manage Play app signing**에서 현재 배포 인증서를 다운로드해 확인했다.

- Play 배포 인증서 SHA-256: `30:0E:4B:65:E7:B2:CE:DC:0E:9F:5F:B6:83:FA:23:45:F3:2A:D6:39:F2:BF:4D:C9:F9:C1:08:B1:07:C4:1A:32`
- SHA-1: `54:1E:F9:D6:01:88:4A:27:30:40:35:2A:65:BC:C7:4C:F9:8A:98:71`
- Kakao Android 키 해시(Base64 SHA-1): `VB751gGISicwQDUqZbzHTPmKmHE=`

Kakao Developers 덩산 앱의 기본 네이티브 앱 키에 위 해시를 추가했다. 기존 Firebase 테스트 APK 해시도 유지했다. Play 앱 서명 키가 변경되거나 Google의 다른 배포 인증서가 적용되면 새 인증서의 해시를 다시 등록해야 한다. 지도 표시 문제를 확인할 때는 먼저 Play 설치본의 실제 서명과 Android 로그를 확인한다. 현재 연결된 USB 테스트폰에는 Firebase 테스트 APK가 설치돼 있으므로, Play 설치본 실기기 재확인은 별도로 필요하다.

## 그룹 초대 URL (2026-12-16)

- 초대 링크: `https://quigmire1.github.io/join/?code=XXXXXXXX`.
- 공개 GitHub Pages 저장소 `quigmire1/quigmire1.github.io`가 안내 페이지와 `/.well-known/assetlinks.json`을 제공한다. Pages에는 초대 코드 목록이나 사용자 데이터가 없다. 가입은 앱의 기존 Supabase RPC에서만 처리한다.
- Play 앱 서명 SHA-256을 `assetlinks.json`에 등록했다. Play 인증서가 교체되면 이 파일도 갱신한다.
- 앱은 링크 코드가 유효하면 로그인 전에도 기기에 임시 보관한다. 로그인 뒤 그룹 탭에서 기존 가입 RPC를 실행한다. 링크가 열리지 않는 브라우저를 위해 페이지에는 앱 열기 버튼과 수동 코드가 있다.
- Android App Links는 Play 버전 1.0.1 / versionCode 2부터 적용된다. 기존 1.0.0에는 인텐트 필터가 없다.
- Play 내부 테스트판 업데이트는 새 AAB 빌드 및 검증 후 명시적으로 `node scripts/publish-play-internal.mjs --publish-internal`을 실행한다. 이 스크립트는 **현재 versionCode 3 전용**이므로 다음 버전에 재사용하려면 코드와 릴리스 이름을 먼저 수정한다. 테스터 이메일 목록은 Play Console에서 따로 관리한다.
