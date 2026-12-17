import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import * as Linking from 'expo-linking';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import 'react-native-reanimated';
import { ActivityIndicator, Text, View } from 'react-native';
import { isSupabaseConfigured } from '@/utils/supabase';
import { rememberAuthCallbackUrl } from '@/utils/authCallback';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { SupportUnreadProvider } from '@/contexts/SupportUnreadContext';
import { initDB } from '@/utils/database';
import { restoreCloudBackupToLocal } from '@/utils/sync';
import { registerPushToken } from '@/utils/pushNotifications';
import { getPendingGroupInvite } from '@/utils/groupInvite';

// Background Task가 가장 먼저 등록되도록 import
import '@/tasks/locationTask';

export const unstable_settings = {
  anchor: '(tabs)',
};

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [dbReadyForUser, setDbReadyForUser] = useState<string | null>(null);
  const restoredUserIdRef = useRef<string | null>(null);
  const userId = session?.user?.id ?? null;
  const dbReady = Boolean(userId && dbReadyForUser === userId);

  useEffect(() => {
    if (!userId) {
      setDbReadyForUser(null);
      return;
    }
    initDB(userId)
      .then(() => setDbReadyForUser(userId))
      .catch(console.error);
  }, [userId]);

  useEffect(() => {
    Linking.getInitialURL()
      .then((url) => {
        if (url) rememberAuthCallbackUrl(url);
      })
      .catch((error) => {
        console.warn('[RootLayout] Failed to read initial URL:', error);
      });

    const subscription = Linking.addEventListener('url', ({ url }) => {
      rememberAuthCallbackUrl(url);
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!dbReady || !userId || restoredUserIdRef.current === userId) {
      return;
    }

    restoredUserIdRef.current = userId;
    restoreCloudBackupToLocal().catch((error) => {
      console.error('[RootLayout] Failed to restore cloud backup:', error);
    });
  }, [dbReady, userId]);

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;

    registerPushToken(userId).catch((error) => {
      console.warn('[RootLayout] Failed to register push token:', error);
    });
  }, [session?.user?.id]);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inAuthCallback = segments.join('/') === 'auth/callback';
    const inJoinLink = segments[0] === 'join';

    if (!session && !inAuthGroup && !inAuthCallback && !inJoinLink) {
      // 인증되지 않았는데 다른 화면에 있다면 로그인 화면으로 리다이렉트
      router.replace('/(auth)/login');
    } else if (session && inAuthGroup) {
      getPendingGroupInvite().then((code) => {
        router.replace(code ? '/(tabs)/groups' : '/(tabs)');
      });
    }
  }, [session, isLoading, segments, router]);

  if (session && !dbReady) {
    return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator /></View>;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
        <Stack.Screen name="join" options={{ headerShown: false }} />
        <Stack.Screen name="records" options={{ headerShown: false }} />
        <Stack.Screen name="support" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  if (!isSupabaseConfigured) {
    return (
      <Text style={{ flex: 1, padding: 36, textAlignVertical: 'center', backgroundColor: 'white', color: 'black' }}>
        이 버전에는 서버 연결 설정이 빠져 있습니다. 배포자에게 수정된 설치 파일을 요청해 주세요.
      </Text>
    );
  }

  return (
    <AuthProvider>
      <SupportUnreadProvider>
        <RootLayoutNav />
      </SupportUnreadProvider>
    </AuthProvider>
  );
}
