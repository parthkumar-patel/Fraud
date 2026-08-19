import { create } from 'zustand';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { OnboardingStep } from '@/lib/onboarding';

export type AuthBootPhase = 'restoring-session' | 'signed-in-boot' | 'ready';
export type AuthOnboardingStatus = 'unknown' | 'required' | 'completed';

interface AuthStore {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  bootPhase: AuthBootPhase;
  isGuest: boolean;
  onboardingStatus: AuthOnboardingStatus;
  onboardingStep: OnboardingStep;
  pendingAuthActionPath: string | null;
  setBootPhase: (phase: AuthBootPhase) => void;
  setSession: (session: Session | null) => void;
  setSignedOut: () => void;
  continueAsGuest: () => void;
  setOnboardingState: (status: AuthOnboardingStatus, step?: OnboardingStep | null) => void;
  setOnboardingStep: (step: OnboardingStep) => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
  setPendingAuthActionPath: (path: string | null) => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  session: null,
  isLoading: true,
  bootPhase: 'restoring-session',
  isGuest: false,
  onboardingStatus: 'unknown',
  onboardingStep: 'intro',
  pendingAuthActionPath: null,

  setBootPhase: (phase) =>
    set({
      bootPhase: phase,
      isLoading: phase !== 'ready',
    }),

  setSession: (session) =>
    set({
      session,
      user: session?.user ?? null,
      ...(session ? { isGuest: false } : {}),
    }),

  setSignedOut: () =>
    set({
      user: null,
      session: null,
      isGuest: false,
      onboardingStatus: 'unknown',
      onboardingStep: 'intro',
      pendingAuthActionPath: null,
      bootPhase: 'ready',
      isLoading: false,
    }),

  continueAsGuest: () =>
    set({
      session: null,
      user: null,
      isGuest: true,
      onboardingStatus: 'unknown',
      onboardingStep: 'intro',
      pendingAuthActionPath: null,
      bootPhase: 'ready',
      isLoading: false,
    }),

  setOnboardingState: (status, step = null) =>
    set({
      onboardingStatus: status,
      onboardingStep: step ?? 'intro',
    }),

  setOnboardingStep: (step) => set({ onboardingStep: step }),

  completeOnboarding: () =>
    set({
      onboardingStatus: 'completed',
      onboardingStep: 'intro',
    }),

  resetOnboarding: () =>
    set({
      onboardingStatus: 'required',
      onboardingStep: 'intro',
    }),

  setPendingAuthActionPath: (path) => set({ pendingAuthActionPath: path }),

  signOut: async () => {
    await supabase.auth.signOut();
    set({
      user: null,
      session: null,
      isGuest: false,
      onboardingStatus: 'unknown',
      onboardingStep: 'intro',
      pendingAuthActionPath: null,
      bootPhase: 'ready',
      isLoading: false,
    });
  },
}));
