import { FontAwesome } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { getSeasonTheme } from '@/constants/season-theme';
import { useAuth } from '@/contexts/AuthContext';
import { useSupportUnread } from '@/contexts/SupportUnreadContext';
import { supabase } from '@/utils/supabase';

type SupportRequest = {
  id: string;
  message: string;
  created_at: string;
  reply: string | null;
  replied_at: string | null;
  user_read_at: string | null;
};

const season = getSeasonTheme();

export default function SupportScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id;
  const { counts, refresh } = useSupportUnread();
  const [message, setMessage] = useState('');
  const userIdRef = useRef(userId);
  userIdRef.current = userId;
  const [requestState, setRequestState] = useState<{ userId?: string; items: SupportRequest[] }>({ items: [] });
  const requests = requestState.userId === userId ? requestState.items : [];
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => { setExpandedId(null); setLoading(true); }, [userId]);

  const load = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase
      .from('support_requests')
      .select('id, message, created_at, reply, replied_at, user_read_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (userIdRef.current !== userId) return;
    if (error) {
      setRequestState({ userId, items: [] });
      Alert.alert('불러오기 실패', error.message);
    } else {
      setRequestState({ userId, items: data ?? [] });
    }
    setLoading(false);
  }, [userId]);

  useFocusEffect(useCallback(() => {
    void load();
    void refresh();
  }, [load, refresh]));

  const submit = async () => {
    const body = message.trim();
    if (!userId || !body || sending) return;
    setSending(true);
    const { error } = await supabase.from('support_requests').insert({ user_id: userId, message: body });
    setSending(false);
    if (error) {
      Alert.alert('전송 실패', error.message);
      return;
    }
    setMessage('');
    await load();
    await refresh();
  };

  const openRequest = async (request: SupportRequest) => {
    setExpandedId(expandedId === request.id ? null : request.id);
    if (!request.reply || request.user_read_at) return;
    const { data, error } = await supabase.rpc('mark_support_reply_read', {
      p_request_id: request.id,
      p_replied_at: request.replied_at,
    });
    if (error) {
      Alert.alert('읽음 처리 실패', error.message);
      return;
    }
    if (!data) Alert.alert('새 답변', '답변이 변경되어 다시 불러왔습니다.');
    await load();
    await refresh();
  };

  return (
    <View style={[styles.container, { backgroundColor: season.pale }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} accessibilityLabel="뒤로 가기" style={styles.back}>
          <FontAwesome name="chevron-left" size={20} color={season.ink} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: season.ink }]}>운영자에게 문의</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.cardTitle}>불편 신고하기</Text>
          <Text style={styles.hint}>내 요청과 답변은 본인과 운영자만 볼 수 있습니다.</Text>
          <TextInput
            style={styles.input}
            multiline
            maxLength={2000}
            value={message}
            onChangeText={setMessage}
            placeholder="어떤 점이 불편하셨나요?"
            placeholderTextColor="#98A2B3"
            textAlignVertical="top"
          />
          <TouchableOpacity
            style={[styles.submit, { backgroundColor: season.accent }, (!message.trim() || sending) && styles.disabled]}
            onPress={submit}
            disabled={!message.trim() || sending}
          >
            <Text style={styles.submitText}>{sending ? '전송 중…' : '운영자에게 보내기'}</Text>
          </TouchableOpacity>
        </View>

        {counts.operator > 0 && (
          <Text style={styles.operatorNotice}>운영자 미확인 요청 {counts.operator}건 · Supabase 대시보드에서 확인하세요.</Text>
        )}

        <Text style={styles.sectionTitle}>내 요청 이력</Text>
        {loading ? <ActivityIndicator color={season.accent} /> : requests.length === 0 ? (
          <Text style={styles.empty}>아직 보낸 요청이 없습니다.</Text>
        ) : requests.map((request) => (
          <TouchableOpacity key={request.id} style={styles.card} onPress={() => void openRequest(request)} activeOpacity={0.85}>
            <View style={styles.requestTop}>
              <Text style={styles.date}>{new Date(request.created_at).toLocaleDateString('ko-KR')}</Text>
              {request.reply && !request.user_read_at && <View style={styles.unreadDot} />}
              <Text style={[styles.state, { color: request.reply ? season.accent : '#667085' }]}>
                {request.reply ? '답변 완료' : '답변 대기'}
              </Text>
            </View>
            <Text style={styles.requestText} numberOfLines={expandedId === request.id ? undefined : 2}>{request.message}</Text>
            {expandedId === request.id && request.reply && (
              <View style={styles.reply}>
                <Text style={[styles.replyTitle, { color: season.accent }]}>운영자 답변</Text>
                <Text style={styles.replyText}>{request.reply}</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 56, paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 14 },
  back: { padding: 6 },
  title: { fontSize: 24, fontWeight: '900' },
  content: { padding: 18, paddingBottom: 44, gap: 12 },
  card: { backgroundColor: '#FFF', borderRadius: 18, padding: 18 },
  cardTitle: { fontSize: 18, fontWeight: '800', color: '#1F2937' },
  hint: { fontSize: 12, color: '#667085', marginTop: 6, marginBottom: 14 },
  input: { minHeight: 116, borderWidth: 1, borderColor: '#D0D5DD', borderRadius: 12, padding: 12, fontSize: 15, color: '#1F2937' },
  submit: { marginTop: 12, borderRadius: 12, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.5 },
  submitText: { color: '#FFF', fontWeight: '800', fontSize: 15 },
  operatorNotice: { color: '#B42318', fontSize: 13, fontWeight: '700' },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1F2937', marginTop: 10 },
  empty: { textAlign: 'center', color: '#667085', padding: 20 },
  requestTop: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8 },
  date: { color: '#667085', fontSize: 12, flex: 1 },
  state: { fontSize: 12, fontWeight: '800' },
  unreadDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#D92D20' },
  requestText: { color: '#1F2937', fontSize: 15, lineHeight: 22 },
  reply: { borderTopWidth: 1, borderTopColor: '#EAECF0', marginTop: 14, paddingTop: 12 },
  replyTitle: { fontSize: 13, fontWeight: '800', marginBottom: 5 },
  replyText: { color: '#344054', fontSize: 14, lineHeight: 21 },
});
