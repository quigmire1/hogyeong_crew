// Explicit, internal-track-only Play release. Run only after reviewing a signed AAB.
import { createPrivateKey, sign } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

if (process.argv[2] !== '--publish-internal') {
  console.error('Usage: node scripts/publish-play-internal.mjs --publish-internal');
  process.exit(2);
}
const packageName = 'com.quigmire1.hogyeongcrew';
const expectedCode = 7;
const keyPath = process.env.PLAY_API_KEY_FILE ?? join(homedir(), '.config/hogyeong-crew/play-api-service-account.json');
const key = JSON.parse(await readFile(keyPath, 'utf8'));
if (key.type !== 'service_account' || key.client_email !== 'hogyeong-play-internal@deongsan-ec7fc.iam.gserviceaccount.com') {
  throw new Error('Unexpected Play API service account');
}
const encoded = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const unsigned = `${encoded({ alg: 'RS256', typ: 'JWT' })}.${encoded({
  iss: key.client_email,
  scope: 'https://www.googleapis.com/auth/androidpublisher',
  aud: 'https://oauth2.googleapis.com/token',
  iat: now,
  exp: now + 1800,
})}`;
const assertion = `${unsigned}.${sign('RSA-SHA256', Buffer.from(unsigned), createPrivateKey(key.private_key)).toString('base64url')}`;
async function request(url, init = {}) {
  const response = await fetch(url, init);
  const body = await response.json();
  if (!response.ok) throw new Error(`${response.status} ${body.error?.message ?? body.error ?? 'request failed'}`);
  return body;
}
const oauth = await request('https://oauth2.googleapis.com/token', {
  method: 'POST',
  headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
});
const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${packageName}/edits`;
const headers = { authorization: `Bearer ${oauth.access_token}` };
const edit = await request(base, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: '{}' });
let committed = false;
try {
  const current = await request(`${base}/${edit.id}/tracks/internal`, { headers });
  const codes = current.releases?.flatMap((release) => release.versionCodes ?? []).map(Number) ?? [];
  if (codes.some((code) => code >= expectedCode)) throw new Error(`Internal track already contains versionCode >= ${expectedCode}`);
  const aab = await readFile(new URL('../builds/hogyeong-crew-play-release.aab', import.meta.url));
  const bundle = await request(`https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${packageName}/edits/${edit.id}/bundles?uploadType=media`, {
    method: 'POST', headers: { ...headers, 'content-type': 'application/octet-stream' }, body: aab,
  });
  if (Number(bundle.versionCode) !== expectedCode) throw new Error(`Uploaded versionCode ${bundle.versionCode}, expected ${expectedCode}`);
  await request(`${base}/${edit.id}/tracks/internal`, {
    method: 'PUT', headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify({ track: 'internal', releases: [{
      name: '1.0.6 내부 테스트', status: 'completed', versionCodes: [String(expectedCode)],
      releaseNotes: [{ language: 'ko-KR', text: '기본 프로필 사진을 앱 내부 이미지로 변경해 사용자 식별값이 외부 이미지 사이트로 전송되지 않도록 했습니다.' }],
    }] }),
  });
  await request(`${base}/${edit.id}:commit`, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: '{}' });
  committed = true;
  console.log(`Published ${packageName} versionCode ${expectedCode} to internal test track`);
} finally {
  if (!committed) await fetch(`${base}/${edit.id}`, { method: 'DELETE', headers }).catch(() => {});
}
