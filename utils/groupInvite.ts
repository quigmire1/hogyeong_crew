import AsyncStorage from '@react-native-async-storage/async-storage';

const PENDING_INVITE_KEY = 'pending_group_invite_code';
export const GROUP_INVITE_ORIGIN = 'https://quigmire1.github.io';

export function normalizeInviteCode(value: unknown): string | null {
  const code = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return /^[A-Z0-9]{8}$/.test(code) ? code : null;
}

export function groupInviteUrl(code: string): string {
  return `${GROUP_INVITE_ORIGIN}/join/?code=${encodeURIComponent(code)}`;
}

export const getPendingGroupInvite = () => AsyncStorage.getItem(PENDING_INVITE_KEY);
export const savePendingGroupInvite = (code: string) => AsyncStorage.setItem(PENDING_INVITE_KEY, code);
export const clearPendingGroupInvite = () => AsyncStorage.removeItem(PENDING_INVITE_KEY);
