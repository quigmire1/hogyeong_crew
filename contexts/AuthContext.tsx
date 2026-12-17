import React, { createContext, useState, useEffect, useContext } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../utils/supabase';
import { AppProfile, loadOrCreateAppProfile, updateAppProfile } from '../utils/appProfile';
import { setDatabaseUser } from '../utils/database';
import { getCurrentSessionId } from '../tasks/locationTask';
import { isHikeTransferRunning } from '../utils/sync';

type AuthContextType = {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  appProfile: AppProfile | null;
  appProfileLoading: boolean;
  saveAppProfile: (patch: Partial<Pick<AppProfile, 'display_name' | 'avatar_url'>>) => Promise<AppProfile>;
  signOut: () => Promise<{ error: Error | null }>;
  refreshUser: () => Promise<User | null>;
};

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  isLoading: true,
  appProfile: null,
  appProfileLoading: true,
  saveAppProfile: async () => { throw new Error('로그인이 필요합니다.'); },
  signOut: async () => ({ error: null }),
  refreshUser: async () => null,
});

export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [appProfile, setAppProfile] = useState<AppProfile | null>(null);
  const [appProfileLoading, setAppProfileLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        setDatabaseUser(session?.user?.id ?? null);
        setSession(session);
        setUser(session?.user ?? null);
      })
      .catch((error) => {
        console.error('[Auth] Failed to restore session:', error);
      })
      .finally(() => {
        setIsLoading(false);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setDatabaseUser(session?.user?.id ?? null);
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setAppProfile(null);
      setAppProfileLoading(false);
      return;
    }
    let active = true;
    setAppProfile((previous) => previous?.user_id === user.id ? previous : null);
    setAppProfileLoading(true);
    loadOrCreateAppProfile(user)
      .then((profile) => { if (active) setAppProfile(profile); })
      .catch((error) => { if (active) console.error('[Auth] App profile load failed:', error); })
      .finally(() => { if (active) setAppProfileLoading(false); });
    return () => { active = false; };
  }, [user?.id]);

  const saveAppProfile = async (patch: Partial<Pick<AppProfile, 'display_name' | 'avatar_url'>>) => {
    if (!user) throw new Error('로그인이 필요합니다.');
    await loadOrCreateAppProfile(user);
    const profile = await updateAppProfile(user.id, patch);
    setAppProfile(profile);
    return profile;
  };

  const refreshUser = async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      console.error('[Auth] Failed to refresh user:', error.message);
      return null;
    }

    setUser(data.user);
    return data.user;
  };

  const signOut = async () => {
    if (isHikeTransferRunning()) {
      return { error: new Error('기록 동기화가 끝난 뒤 로그아웃해 주세요.') };
    }
    if (await getCurrentSessionId()) {
      return { error: new Error('진행 중인 덩산 기록을 종료한 뒤 로그아웃해 주세요.') };
    }
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('[Auth] Sign out failed:', error.message);
      return { error };
    }

    setSession(null);
    setUser(null);
    setAppProfile(null);
    return { error: null };
  };

  return (
    <AuthContext.Provider value={{ session, user, isLoading, appProfile, appProfileLoading, saveAppProfile, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};
