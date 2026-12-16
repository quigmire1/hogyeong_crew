import { getSeasonTheme } from '@/constants/season-theme';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useColorScheme } from '../../hooks/use-color-scheme';
import {
  NATIVE_AUTH_CALLBACK_URL,
  isAuthCallbackUrl,
  rememberAuthCallbackUrl
} from '../../utils/authCallback';
import { supabase } from '../../utils/supabase';
import { PRIVACY_POLICY_URL } from '../../utils/legalLinks';

const season = getSeasonTheme();

// WebBrowser 닫기 처리를 위해 필요
WebBrowser.maybeCompleteAuthSession();

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function waitForAuthCallbackUrl(
  getCallbackUrl: () => string | null,
  expectedRedirectUrl: string,
  attempts = 20,
  intervalMs = 500,
) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const callbackUrl = getCallbackUrl();
    if (isAuthCallbackUrl(callbackUrl, expectedRedirectUrl)) return callbackUrl;

    const linkingUrl = Linking.getLinkingURL();
    if (isAuthCallbackUrl(linkingUrl, expectedRedirectUrl)) return linkingUrl;

    const initialUrl = await Linking.getInitialURL();
    if (isAuthCallbackUrl(initialUrl, expectedRedirectUrl)) return initialUrl;

    await wait(intervalMs);
  }

  return null;
}

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [kakaoLoading, setKakaoLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const router = useRouter();

  async function signInWithEmail() {
    if (!email || !password) {
      Alert.alert('입력 오류', '이메일과 비밀번호를 모두 입력해주세요.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) Alert.alert('로그인 실패', error.message);
    } catch (error) {
      Alert.alert('로그인 실패', error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }

  async function signUpWithEmail() {
    if (!email || !password) {
      Alert.alert('입력 오류', '이메일과 비밀번호를 모두 입력해주세요.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) Alert.alert('가입 실패', error.message);
      else Alert.alert('가입 성공! 🎉', '이메일 인증 메일을 확인해주세요.');
    } catch (error) {
      Alert.alert('가입 실패', error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }

  async function signInWithKakao() {
    setKakaoLoading(true);
    try {
      const redirectUrl = NATIVE_AUTH_CALLBACK_URL;
      rememberAuthCallbackUrl(null);

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'kakao',
        options: {
          redirectTo: redirectUrl,
          skipBrowserRedirect: true,
        },
      });

      if (error) {
        Alert.alert('카카오 로그인 준비 실패', error.message);
        return;
      }

      if (!data?.url) {
        Alert.alert('카카오 로그인 준비 실패', 'Supabase에서 카카오 로그인 주소를 받지 못했습니다.');
        return;
      }

      let callbackUrl: string | null = null;
      let hasRoutedToCallback = false;
      const routeToCallback = (url: string) => {
        if (hasRoutedToCallback) return;
        callbackUrl = url;
        rememberAuthCallbackUrl(url);
        hasRoutedToCallback = true;
        router.replace({
          pathname: '/auth/callback',
          params: { url },
        });
      };

      // Android deep links are routed by Expo Router; routing them again here can
      // mount the callback twice and consume a one-time auth code twice.
      const subscription = Platform.OS === 'android' ? null : Linking.addEventListener('url', ({ url }) => {
        if (isAuthCallbackUrl(url, redirectUrl)) routeToCallback(url);
      });

      try {
        // Android의 openAuthSessionAsync는 커스텀 스킴 복귀를 dismiss로 돌려주는 경우가
        // 있어, Android에서는 Linking 이벤트가 직접 콜백 URL을 받도록 일반 브라우저를 엽니다.
        const result = Platform.OS === 'android'
          ? await WebBrowser.openBrowserAsync(data.url)
          : await WebBrowser.openAuthSessionAsync(data.url, redirectUrl);

        if (result.type === 'success') {
          if ('url' in result && isAuthCallbackUrl(result.url, redirectUrl)) {
            routeToCallback(result.url);
          } else {
            Alert.alert(
              '로그인 콜백 오류',
              '브라우저가 로그인 완료를 반환했지만 앱이 처리할 수 있는 콜백 주소가 아닙니다.',
            );
          }
        } else if (result.type === 'cancel') {
          console.log('사용자가 로그인을 취소했습니다.');
          Alert.alert('카카오 로그인 취소', '카카오 인증이 완료되지 않았습니다.');
        } else if (result.type === 'dismiss' && Platform.OS !== 'android') {
          const returnedUrl = await waitForAuthCallbackUrl(() => callbackUrl, redirectUrl);

          if (returnedUrl) {
            routeToCallback(returnedUrl);
          } else {
            Alert.alert(
              '앱 복귀 실패',
              '카카오 인증 창은 닫혔지만 앱으로 돌아오는 로그인 콜백을 받지 못했습니다.',
            );
          }
        } else if (Platform.OS === 'android' && (result.type === 'opened' || result.type === 'dismiss')) {
          // Android reports browser opening, not login completion; the deep-link route handles the callback.
        } else if (result.type === 'locked') {
          Alert.alert('로그인 에러', '브라우저가 잠겨있어 로그인을 진행할 수 없습니다.');
        } else {
          Alert.alert('로그인 실패', `카카오 로그인이 완료되지 않았습니다. (상태 코드: ${result.type})`);
        }
      } finally {
        subscription?.remove();
      }
    } catch (error) {
      Alert.alert('에러', error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.');
    } finally {
      setKakaoLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: isDark ? '#0D0D0D' : season.pale }}
      >
        {/* 계절별 상단 배경 */}
        <ImageBackground source={season.image} resizeMode="cover" style={styles.headerGradient}>
          <View style={styles.logoArea}>
            <Text style={styles.logoEmoji}>⛰️</Text>
            <Text style={[styles.logoTitle, { color: season.ink }]}>덩산</Text>
            <Text style={[styles.logoSubtitle, { color: season.ink }]}>근엄한 덩산은 가라.</Text>
          </View>
        </ImageBackground>

        {/* 로그인 카드 */}
        <View style={[styles.card, { backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF' }]}>
          {/* 탭 전환 */}
          <View style={[styles.tabContainer, { backgroundColor: isDark ? '#2A2A2A' : '#F0F0F0' }]}>
            <TouchableOpacity
              style={[styles.tab, !isSignUp && styles.tabActive]}
              onPress={() => setIsSignUp(false)}
            >
              <Text style={[styles.tabText, !isSignUp && styles.tabTextActive]}>로그인</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, isSignUp && styles.tabActive]}
              onPress={() => setIsSignUp(true)}
            >
              <Text style={[styles.tabText, isSignUp && styles.tabTextActive]}>회원가입</Text>
            </TouchableOpacity>
          </View>

          {/* 입력 필드 */}
          <TextInput
            style={[styles.input, { borderColor: isDark ? '#333' : '#E0E0E0', color: isDark ? '#FFF' : '#111', backgroundColor: isDark ? '#2A2A2A' : '#FAFAFA' }]}
            onChangeText={setEmail}
            value={email}
            placeholder="이메일 주소"
            placeholderTextColor={isDark ? '#555' : '#AAA'}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextInput
            style={[styles.input, { borderColor: isDark ? '#333' : '#E0E0E0', color: isDark ? '#FFF' : '#111', backgroundColor: isDark ? '#2A2A2A' : '#FAFAFA' }]}
            onChangeText={setPassword}
            value={password}
            secureTextEntry
            placeholder="비밀번호"
            placeholderTextColor={isDark ? '#555' : '#AAA'}
            autoCapitalize="none"
          />

          {/* 이메일 버튼 */}
          <TouchableOpacity
            style={[styles.primaryButton, loading && styles.buttonDisabled]}
            onPress={isSignUp ? signUpWithEmail : signInWithEmail}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color="#FFF" />
              : <Text style={styles.primaryButtonText}>{isSignUp ? '가입하기' : '로그인'}</Text>
            }
          </TouchableOpacity>

          {/* 구분선 */}
          <View style={styles.divider}>
            <View style={[styles.dividerLine, { backgroundColor: isDark ? '#333' : '#E8E8E8' }]} />
            <Text style={[styles.dividerText, { color: isDark ? '#555' : '#AAA' }]}>또는</Text>
            <View style={[styles.dividerLine, { backgroundColor: isDark ? '#333' : '#E8E8E8' }]} />
          </View>

          <TouchableOpacity onPress={() => void Linking.openURL(PRIVACY_POLICY_URL)} accessibilityRole="link" style={styles.privacyLink}>
            <Text style={styles.privacyLinkText}>개인정보처리방침 보기</Text>
          </TouchableOpacity>

          {/* 카카오 로그인 버튼 */}
          <TouchableOpacity
            style={[styles.kakaoButton, kakaoLoading && styles.buttonDisabled]}
            onPress={signInWithKakao}
            disabled={kakaoLoading}
            activeOpacity={0.85}
          >
            {kakaoLoading ? (
              <ActivityIndicator color="#3B1D1D" />
            ) : (
              <>
                <Text style={styles.kakaoIcon}>💬</Text>
                <Text style={styles.kakaoButtonText}>
                  {isSignUp ? '카카오톡으로 시작하기' : '카카오톡으로 계속하기'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <Text style={[styles.termsText, { color: isDark ? '#555' : '#AAA' }]}>
            로그인 전 개인정보처리방침을 확인해주세요.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  headerGradient: {
    paddingTop: 80,
    paddingBottom: 60,
    alignItems: 'center',
  },
  logoArea: {
    alignItems: 'center',
  },
  logoEmoji: {
    fontSize: 64,
    marginBottom: 12,
  },
  logoTitle: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -1,
  },
  logoSubtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 6,
    fontWeight: '500',
  },
  card: {
    flex: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -24,
    padding: 28,
    paddingTop: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 8,
  },
  tabContainer: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    marginBottom: 28,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: season.accent,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#888',
  },
  tabTextActive: {
    color: '#FFF',
  },
  input: {
    height: 54,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 14,
    fontSize: 16,
  },
  primaryButton: {
    height: 54,
    borderRadius: 12,
    backgroundColor: season.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
    shadowColor: season.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '700',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 13,
    fontWeight: '500',
  },
  kakaoButton: {
    height: 54,
    borderRadius: 12,
    backgroundColor: '#FEE500',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#FEE500',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  kakaoIcon: {
    fontSize: 22,
  },
  kakaoButtonText: {
    color: '#3B1D1D',
    fontSize: 17,
    fontWeight: '700',
  },
  termsText: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 20,
    lineHeight: 18,
  },
  privacyLink: { alignSelf: 'center', paddingVertical: 10, paddingHorizontal: 12, marginBottom: 10 },
  privacyLinkText: { color: '#1B5E88', textDecorationLine: 'underline', fontSize: 14, fontWeight: '700' },
});
