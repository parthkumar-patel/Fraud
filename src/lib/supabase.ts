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

const isBrowserRuntime = typeof window !== 'undefined';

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
    // Expo Router runs server-side rendering in Node during bundling.
    // AsyncStorage accesses `window` on web shims and crashes in that context.
    // Disable session persistence/refresh for server render runtime.
    storage: isBrowserRuntime ? AsyncStorage : undefined,
    autoRefreshToken: isBrowserRuntime,
    persistSession: isBrowserRuntime,
    detectSessionInUrl: false,
  },
});
