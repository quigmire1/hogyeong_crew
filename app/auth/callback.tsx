import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet, Alert } from 'react-native';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  extractAuthCallbackParams,
  getAuthCallbackError,
  parseAuthCallback
} from '../../utils/authCallback';
import { supabase } from '../../utils/supabase';

// OAuth 인증 후 브라우저 세션 완료 처리
WebBrowser.maybeCompleteAuthSession();

export default function AuthCallbackScreen() {
  const router = useRouter();
  const { url } = useLocalSearchParams<{ url?: string | string[] }>();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const callbackUrl = Array.isArray(url) ? url[0] : url;
        const resolvedUrl = callbackUrl || await Linking.getInitialURL();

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
          router.replace('/(tabs)');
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
      }
    };

    handleCallback();
  }, [router, url]);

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
