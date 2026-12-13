import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/utils/supabase';

type UnreadCounts = { user: number; operator: number };
const EMPTY: UnreadCounts = { user: 0, operator: 0 };
const SupportUnreadContext = createContext({
  counts: EMPTY,
  refresh: async () => {},
});

export const useSupportUnread = () => useContext(SupportUnreadContext);

export function SupportUnreadProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const userIdRef = useRef(userId);
  userIdRef.current = userId;
  const [state, setState] = useState<{ userId: string | null; counts: UnreadCounts }>({ userId: null, counts: EMPTY });

  const refresh = useCallback(async () => {
    if (!userId) {
      setState({ userId: null, counts: EMPTY });
      return;
    }
    const { data, error } = await supabase.rpc('get_support_unread_counts');
    if (error) {
      console.warn('[Support] unread count unavailable:', error.message);
      return;
    }
    if (userIdRef.current !== userId) return;
    setState({ userId, counts: {
      user: Number(data?.user_unread ?? 0),
      operator: Number(data?.operator_unread ?? 0),
    } });
  }, [userId]);

  useEffect(() => {
    void refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    // ponytail: one foreground poll gives badges without push-token plumbing.
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void refresh();
    }, 60_000);
    return () => {
      subscription.remove();
      clearInterval(timer);
    };
  }, [refresh]);

  return <SupportUnreadContext.Provider value={{ counts: state.userId === userId ? state.counts : EMPTY, refresh }}>{children}</SupportUnreadContext.Provider>;
}
