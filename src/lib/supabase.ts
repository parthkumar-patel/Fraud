import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase env vars. Check EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env.local',
  );
}

/**
 * Singleton Supabase client — import this everywhere, never call createClient() again.
 * Auth session is persisted in AsyncStorage (device keychain on mobile).
 *
 * Security note:
 * - Anon key is safe in bundle — Row Level Security locks down all data access.
 * - Service role key is NEVER in this file — Edge Functions only.
 * - camera_session_token is NEVER stored here — Zustand proofStore only (memory).
 */
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
