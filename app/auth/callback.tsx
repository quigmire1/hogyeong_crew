import { useEffect, useRef } from 'react';
import { View, ActivityIndicator, StyleSheet, Alert } from 'react-native';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  extractAuthCallbackParams,
  getPendingAuthCallbackUrl,
  getAuthCallbackError,
  isAuthCallbackUrl,
  NATIVE_AUTH_CALLBACK_URL,
  parseAuthCallback,
  rememberAuthCallbackUrl,
} from '../../utils/authCallback';
import { supabase } from '../../utils/supabase';
import { getPendingGroupInvite } from '../../utils/groupInvite';

// OAuth 인증 후 브라우저 세션 완료 처리
WebBrowser.maybeCompleteAuthSession();

export default function AuthCallbackScreen() {
  const router = useRouter();
  const routeSearchParams = useLocalSearchParams<Record<string, string | string[]>>();
  const handled = useRef(false);

  useEffect(() => {
    const handleCallback = async () => {
      if (handled.current) return;
      try {
        const callbackUrl = Array.isArray(routeSearchParams.url) ? routeSearchParams.url[0] : routeSearchParams.url;
        const routeParams = new URLSearchParams();
        for (const key of ['code', 'access_token', 'refresh_token', 'error', 'error_code', 'error_description']) {
          const value = routeSearchParams[key];
          if (value) routeParams.set(key, Array.isArray(value) ? value[0] : value);
        }
        const routeUrl = routeParams.size ? `${NATIVE_AUTH_CALLBACK_URL}?${routeParams}` : null;
        const initialUrl = await Linking.getInitialURL();
        const resolvedUrl = [callbackUrl, getPendingAuthCallbackUrl(), routeUrl, Linking.getLinkingURL(), initialUrl]
          .find((candidate) => isAuthCallbackUrl(candidate) && !!extractAuthCallbackParams(candidate).toString());
        handled.current = true;

        if (!resolvedUrl) {
          Alert.alert(
            '로그인 콜백 없음',
            '앱이 로그인 결과 주소를 받지 못했습니다. 다시 로그인해주세요.',
          );
          router.replace('/(auth)/login');
          return;
        }

        const params = extractAuthCallbackParams(resolvedUrl);
        const authError = getAuthCallbackError(params);
        if (authError) {
          Alert.alert(authError.title, authError.message);
          router.replace('/(auth)/login');
          return;
        }

        const { code, accessToken, refreshToken } = parseAuthCallback(resolvedUrl);

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            Alert.alert('로그인 세션 생성 실패', error.message);
            router.replace('/(auth)/login');
            return;
          }
        } else if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (error) {
            Alert.alert('로그인 세션 저장 실패', error.message);
            router.replace('/(auth)/login');
            return;
          }
        } else {
          Alert.alert(
            '로그인 인증값 없음',
            '카카오 인증 결과에 세션을 만들 수 있는 코드나 토큰이 없습니다.',
          );
          router.replace('/(auth)/login');
          return;
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          const invite = await getPendingGroupInvite();
          router.replace(invite ? '/(tabs)/groups' : '/(tabs)');
        } else {
          Alert.alert(
            '로그인 세션 없음',
            '인증은 처리됐지만 앱에 로그인 세션이 저장되지 않았습니다.',
          );
          router.replace('/(auth)/login');
        }
      } catch (error) {
        Alert.alert(
          '로그인 처리 오류',
          error instanceof Error ? error.message : '인증 정보를 처리하지 못했습니다.',
        );
        router.replace('/(auth)/login');
      } finally {
        rememberAuthCallbackUrl(null);
      }
    };

    handleCallback();
  }, [router, routeSearchParams]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#2ECC71" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
