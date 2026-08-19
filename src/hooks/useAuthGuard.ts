import { useCallback, useEffect, useRef } from 'react';
import { useRouter, useSegments } from 'expo-router';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import {
  getUserOnboardingState,
  loadOnboardingProgress,
  resolveOnboardingRoute,
} from '@/lib/onboarding';

/**
 * Restores auth, resolves onboarding state, and keeps route access consistent.
 */
export function useAuthGuard() {
  const router = useRouter();
  const segments = useSegments();
  const {
    session,
    bootPhase,
    isGuest,
    onboardingStatus,
    onboardingStep,
    pendingAuthActionPath,
    setBootPhase,
    setSession,
    setSignedOut,
    setOnboardingState,
    setPendingAuthActionPath,
  } = useAuthStore();
  const hydrationIdRef = useRef(0);

  const hydrateSession = useCallback(
    async (nextSession: Session | null) => {
      const hydrationId = hydrationIdRef.current + 1;
      hydrationIdRef.current = hydrationId;

      if (!nextSession) {
        setSignedOut();
        return;
      }

      setSession(nextSession);
      setBootPhase('signed-in-boot');

      try {
        const onboarding = await getUserOnboardingState(nextSession.user.id);

        if (hydrationIdRef.current !== hydrationId) return;

        setOnboardingState(
          onboarding.status,
          onboarding.status === 'required' ? onboarding.step : null,
        );
      } catch (error) {
        console.warn('[auth] Failed to resolve onboarding state:', error);

        if (hydrationIdRef.current !== hydrationId) return;

        const localProgress = await loadOnboardingProgress(nextSession.user.id);
        setOnboardingState('required', localProgress?.step ?? 'intro');
      } finally {
        if (hydrationIdRef.current === hydrationId) {
          setBootPhase('ready');
        }
      }
    },
    [setBootPhase, setOnboardingState, setSession, setSignedOut],
  );

  useEffect(() => {
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, newSession) => {
      void hydrateSession(newSession);
    });

    supabase.auth.getSession().then(({ data }) => {
      void hydrateSession(data.session);
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, [hydrateSession]);

  useEffect(() => {
    if (bootPhase !== 'ready') return;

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

    if (!session) {
      return;
    }

    if (onboardingStatus === 'required') {
      const onboardingRoute = resolveOnboardingRoute(onboardingStep);

      if (!inOnboardingGroup) {
        router.replace(onboardingRoute as never);
      }
      return;
    }

    if (pendingAuthActionPath) {
      const path = pendingAuthActionPath;
      setPendingAuthActionPath(null);
      router.replace(path as never);
      return;
    }

    if (inAuthGroup || inOnboardingGroup) {
      router.replace('/(tabs)');
      return;
    }
  }, [
    bootPhase,
    session,
    isGuest,
    onboardingStatus,
    onboardingStep,
    pendingAuthActionPath,
    segments,
    router,
    setPendingAuthActionPath,
  ]);

  return { session, isGuest, bootPhase };
}
