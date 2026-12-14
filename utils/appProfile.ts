import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';

export type AppProfile = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
};

export const normalizeAvatarUrl = (url: string) =>
  url.replace(/^http:\/\/k\.kakaocdn\.net\//i, 'https://k.kakaocdn.net/');

const nonEmpty = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

const providerName = (user: User) =>
  nonEmpty(user.user_metadata?.full_name)
  ?? nonEmpty(user.user_metadata?.name)
  ?? nonEmpty(user.email?.split('@')[0])
  ?? '크루원';

const providerAvatar = (user: User) => {
  const url = nonEmpty(user.user_metadata?.avatar_url) ?? nonEmpty(user.user_metadata?.picture);
  return url ? normalizeAvatarUrl(url) : null;
};

export const appDisplayName = (user: User | null, profile: AppProfile | null) =>
  (user && profile?.user_id === user.id ? profile.display_name : null)
  ?? (user ? providerName(user) : '크루원');

export const appAvatarUrl = (user: User | null, profile: AppProfile | null) =>
  user && profile?.user_id === user.id
    ? profile.avatar_url
    : user ? providerAvatar(user) : null;

export async function loadOrCreateAppProfile(user: User): Promise<AppProfile> {
  const read = () => supabase.from('app_profiles')
    .select('user_id, display_name, avatar_url').eq('user_id', user.id).maybeSingle();
  const { data: existing, error: readError } = await read();
  if (readError) throw readError;
  if (existing) return existing;

  const { data, error } = await supabase.from('app_profiles')
    .insert({ user_id: user.id, display_name: providerName(user).slice(0, 50), avatar_url: providerAvatar(user) })
    .select('user_id, display_name, avatar_url').single();
  if (!error && data) return data;
  if (error?.code === '23505') {
    const retry = await read();
    if (retry.error) throw retry.error;
    if (retry.data) return retry.data;
  }
  throw error ?? new Error('앱 프로필을 만들지 못했습니다.');
}

export async function updateAppProfile(userId: string, patch: Partial<Pick<AppProfile, 'display_name' | 'avatar_url'>>): Promise<AppProfile> {
  const { data, error } = await supabase.from('app_profiles')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('user_id', userId)
    .select('user_id, display_name, avatar_url').single();
  if (error) throw error;
  return data;
}
