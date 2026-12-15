import { createPrivateKey, sign } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

const packageName = 'com.quigmire1.hogyeongcrew';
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
const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
});
const token = await tokenResponse.json();
if (!tokenResponse.ok) throw new Error(`OAuth failed (${tokenResponse.status}): ${token.error ?? 'unknown error'}`);

const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${packageName}/edits`;
const headers = { authorization: `Bearer ${token.access_token}` };
const createResponse = await fetch(base, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: '{}' });
const edit = await createResponse.json();
if (!createResponse.ok) throw new Error(`Play API access failed (${createResponse.status}): ${edit.error?.message ?? 'unknown error'}`);

try {
  const tracksResponse = await fetch(`${base}/${edit.id}/tracks`, { headers });
  const tracks = await tracksResponse.json();
  if (!tracksResponse.ok) throw new Error(`Track read failed (${tracksResponse.status}): ${tracks.error?.message ?? 'unknown error'}`);
  const internal = tracks.tracks?.find((track) => track.track === 'internal');
  console.log(`Play API connected: ${packageName}`);
  console.log(`Internal track: ${internal?.releases?.map((release) => `${release.name ?? 'unnamed'} (${release.status})`).join(', ') || 'no release'}`);
} finally {
  const cleanup = await fetch(`${base}/${edit.id}`, { method: 'DELETE', headers });
  if (!cleanup.ok) console.warn(`Temporary edit cleanup returned HTTP ${cleanup.status}`);
}
