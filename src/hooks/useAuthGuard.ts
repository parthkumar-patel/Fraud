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
  const {
    session,
    isGuest,
    hasCompletedOnboarding,
    pendingAuthActionPath,
    isLoading,
    setSession,
    setPendingAuthActionPath,
  } = useAuthStore();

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
    const inTabsGroup = segments[0] === '(tabs)';
    const inOnboardingGroup = segments[0] === '(onboarding)';
    const inModalGroup = segments[0] === '(modals)';
    const inJoinRoute = segments[0] === 'join';
    const isAllowedForGuest = inTabsGroup || inModalGroup || inJoinRoute;

    if (!session && !isGuest) {
      if (!inAuthGroup && !inJoinRoute) {
        router.replace('/(auth)');
      }
      return;
    }

    if (isGuest) {
      if (inAuthGroup) return;
      if (!isAllowedForGuest) {
        router.replace('/(tabs)');
      }
      return;
    }

    if (session && inAuthGroup) {
      if (pendingAuthActionPath) {
        const path = pendingAuthActionPath;
        setPendingAuthActionPath(null);
        router.replace(path as never);
        return;
      }
      router.replace(hasCompletedOnboarding ? '/(tabs)' : '/(onboarding)/intro');
      return;
    }

    if (session && !hasCompletedOnboarding && inTabsGroup) {
      router.replace('/(onboarding)/intro');
      return;
    }

    if (session && hasCompletedOnboarding && inOnboardingGroup) {
      router.replace('/(tabs)');
    }
  }, [
    session,
    isGuest,
    hasCompletedOnboarding,
    pendingAuthActionPath,
    segments,
    isLoading,
    router,
    setPendingAuthActionPath,
  ]);

  return { session, isGuest, isLoading };
}
