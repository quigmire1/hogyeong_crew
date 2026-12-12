import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = readFileSync(new URL('../utils/authCallback.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const auth = await import(`data:text/javascript,${encodeURIComponent(js)}`);

const url = 'hogyeongcrew://auth/callback#access_token=test-access&refresh_token=test-refresh';
auth.rememberAuthCallbackUrl(url);
assert.equal(auth.getPendingAuthCallbackUrl(), url);
assert.deepEqual(auth.parseAuthCallback(url), {
  code: null,
  accessToken: 'test-access',
  refreshToken: 'test-refresh',
});
auth.rememberAuthCallbackUrl(null);
assert.equal(auth.getPendingAuthCallbackUrl(), null);
