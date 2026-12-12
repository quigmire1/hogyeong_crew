export const AUTH_CALLBACK_PATH = 'auth/callback';
export const NATIVE_AUTH_CALLBACK_URL = 'hogyeongcrew://auth/callback';

// Keep the warm-start deep link until the callback route can read it.
let pendingAuthCallbackUrl: string | null = null;
export const rememberAuthCallbackUrl = (url: string | null) => {
  if (url === null) pendingAuthCallbackUrl = null;
  else if (isAuthCallbackUrl(url)) pendingAuthCallbackUrl = url;
};
export const getPendingAuthCallbackUrl = () => pendingAuthCallbackUrl;

export type AuthCallbackParams = {
  code: string | null;
  accessToken: string | null;
  refreshToken: string | null;
};

export type AuthCallbackErrorInfo = {
  title: string;
  message: string;
};

const normalizePath = (path: string) => path.replace(/^\/+/, '');

export function isAuthCallbackUrl(url?: string | null, expectedRedirectUrl?: string): url is string {
  if (!url) return false;

  if (expectedRedirectUrl && url.startsWith(expectedRedirectUrl)) return true;
  if (url.startsWith(NATIVE_AUTH_CALLBACK_URL)) return true;
  if (url.includes(`/--/${AUTH_CALLBACK_PATH}`)) return true;

  try {
    const parsed = new URL(url);
    return parsed.protocol === 'hogyeongcrew:' &&
      parsed.hostname === 'auth' &&
      normalizePath(parsed.pathname) === 'callback';
  } catch {
    return false;
  }
}

export function extractAuthCallbackParams(url: string): URLSearchParams {
  const params = new URLSearchParams();
  const [withoutHash, hash = ''] = url.split('#');
  const query = withoutHash.split('?')[1] ?? '';

  new URLSearchParams(hash).forEach((value, key) => {
    params.set(key, value);
  });
  new URLSearchParams(query).forEach((value, key) => {
    params.set(key, value);
  });

  return params;
}

export function getAuthCallbackError(params: URLSearchParams): AuthCallbackErrorInfo | null {
  const error = params.get('error');
  const description = params.get('error_description');
  const code = params.get('error_code');
  const rawMessage = description || error || code;

  if (!rawMessage) return null;

  if (error === 'access_denied' || /cancel|denied|user/i.test(rawMessage)) {
    return {
      title: '카카오 로그인 취소',
      message: '카카오 인증이 완료되지 않았습니다. 다시 로그인해주세요.',
    };
  }

  if (/redirect|callback|uri/i.test(rawMessage)) {
    return {
      title: '로그인 설정 오류',
      message: '카카오 또는 Supabase의 Redirect URI 설정이 맞지 않습니다.',
    };
  }

  return {
    title: '카카오 로그인 실패',
    message: rawMessage,
  };
}

export function parseAuthCallback(url: string): AuthCallbackParams {
  const params = extractAuthCallbackParams(url);

  return {
    code: params.get('code'),
    accessToken: params.get('access_token'),
    refreshToken: params.get('refresh_token'),
  };
}
