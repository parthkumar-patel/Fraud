import { create } from 'zustand';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthStore {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isGuest: boolean;
  hasCompletedOnboarding: boolean;
  pendingAuthActionPath: string | null;
  setSession: (session: Session | null) => void;
  continueAsGuest: () => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
  setPendingAuthActionPath: (path: string | null) => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  session: null,
  isLoading: true,
  isGuest: false,
  hasCompletedOnboarding: false,
  pendingAuthActionPath: null,

  setSession: (session) =>
    set({
      session,
      user: session?.user ?? null,
      isGuest: false,
      isLoading: false,
    }),

  continueAsGuest: () =>
    set({
      session: null,
      user: null,
      isGuest: true,
      isLoading: false,
    }),

  completeOnboarding: () => set({ hasCompletedOnboarding: true }),
  resetOnboarding: () => set({ hasCompletedOnboarding: false }),
  setPendingAuthActionPath: (path) => set({ pendingAuthActionPath: path }),

  signOut: async () => {
    await supabase.auth.signOut();
    set({
      user: null,
      session: null,
      isGuest: false,
      hasCompletedOnboarding: false,
      pendingAuthActionPath: null,
      isLoading: false,
    });
  },
}));
