import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export const SUPABASE_TABLES = {
  SESSIONS: 'sessions',
  LOCATIONS: 'locations',
  PHOTOS: 'photos',
  HIKE_SESSIONS: 'hike_sessions',
} as const;

export const SUPABASE_STORAGE_BUCKETS = {
  PHOTOS: 'photos',
  AVATARS: 'avatars',
} as const;

const client = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false, // React Native에서는 기본적으로 false
  },
}) : null;

// RootLayout only mounts authenticated services and routes when configured.
export const isSupabaseConfigured = client !== null;
export const supabase = client!;
