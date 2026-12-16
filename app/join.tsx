import { useEffect } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { normalizeInviteCode, savePendingGroupInvite } from '@/utils/groupInvite';

export default function JoinGroupLink() {
  const params = useLocalSearchParams<{ code?: string | string[] }>();
  const { session, isLoading } = useAuth();
  const router = useRouter();
  const code = normalizeInviteCode(Array.isArray(params.code) ? params.code[0] : params.code);

  useEffect(() => {
    if (isLoading) return;
    let active = true;
    (async () => {
      if (!code) {
        Alert.alert('초대 링크 오류', '올바른 그룹 초대 링크가 아닙니다.');
        router.replace(session ? '/(tabs)/groups' : '/(auth)/login');
        return;
      }
      try {
        await savePendingGroupInvite(code);
        if (active) router.replace(session ? '/(tabs)/groups' : '/(auth)/login');
      } catch {
        if (active) {
          Alert.alert('초대 링크 오류', '초대 정보를 저장하지 못했습니다. 다시 열어주세요.');
          router.replace(session ? '/(tabs)/groups' : '/(auth)/login');
        }
      }
    })();
    return () => { active = false; };
  }, [code, isLoading, router, session]);

  return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator /></View>;
}
