import { useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';

/**
 * Listens to Supabase auth state and redirects:
 * - No session → (auth) group
 * - Session exists → (tabs) group
 *
 * Mount once at the root layout.
 */
export function useAuthGuard() {
  const router = useRouter();
  const segments = useSegments();
  const { session, isLoading, setSession } = useAuthStore();

  useEffect(() => {
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, [setSession]);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!session && !inAuthGroup) {
      router.replace('/(auth)');
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [session, segments, isLoading, router]);

  return { session, isLoading };
}
