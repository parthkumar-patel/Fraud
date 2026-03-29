import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ChallengeDurationType = 'weekly' | 'monthly' | 'sprint_7' | 'sprint_30';
export type ChallengeStakeType = 'ice_cream' | 'squats_reel' | 'custom_vote';

export interface ChallengeCreationDraft {
  name: string;
  description: string;
  durationType: ChallengeDurationType;
  sessionsPerWeek: number;
  minSessionMinutes: number;
  inviteCode: string | null;
  geofenceName: string | null;
  geofencePolygon: unknown | null;
  geofenceRadiusM: number;
  geofenceBufferM: number;
  strictMode: boolean;
  stakeType: ChallengeStakeType;
  stakeDescription: string | null;
}

export const DEFAULT_CHALLENGE_CREATION_DRAFT: ChallengeCreationDraft = {
  name: '',
  description: '',
  durationType: 'weekly',
  sessionsPerWeek: 4,
  minSessionMinutes: 45,
  inviteCode: null,
  geofenceName: null,
  geofencePolygon: null,
  geofenceRadiusM: 100,
  geofenceBufferM: 15,
  strictMode: false,
  stakeType: 'ice_cream',
  stakeDescription: null,
};

interface ChallengeCreationStore {
  draft: ChallengeCreationDraft;
  updateDraft: (patch: Partial<ChallengeCreationDraft>) => void;
  setDurationType: (durationType: ChallengeDurationType) => void;
  setSessionsPerWeek: (sessionsPerWeek: number) => void;
  setMinSessionMinutes: (minSessionMinutes: number) => void;
  applyRecNorthTemplate: () => void;
  resetDraft: () => void;
}

export const useChallengeCreationStore = create<ChallengeCreationStore>()(
  persist(
    (set) => ({
      draft: DEFAULT_CHALLENGE_CREATION_DRAFT,

      updateDraft: (patch) =>
        set((state) => ({
          draft: {
            ...state.draft,
            ...patch,
          },
        })),

      setDurationType: (durationType) =>
        set((state) => ({
          draft: {
            ...state.draft,
            durationType,
          },
        })),

      setSessionsPerWeek: (sessionsPerWeek) =>
        set((state) => ({
          draft: {
            ...state.draft,
            sessionsPerWeek: Math.max(1, Math.min(7, Math.round(sessionsPerWeek))),
          },
        })),

      setMinSessionMinutes: (minSessionMinutes) =>
        set((state) => ({
          draft: {
            ...state.draft,
            minSessionMinutes: Math.max(15, Math.min(180, Math.round(minSessionMinutes))),
          },
        })),

      applyRecNorthTemplate: () =>
        set((state) => ({
          draft: {
            ...state.draft,
            name: state.draft.name.trim() ? state.draft.name : 'REC NORTH 4×',
            description: state.draft.description.trim()
              ? state.draft.description
              : 'Lock in four clean sessions a week at Rec North.',
            durationType: 'weekly',
            sessionsPerWeek: 4,
            minSessionMinutes: 45,
            geofenceName: 'Rec North',
            geofenceRadiusM: 100,
            geofenceBufferM: 15,
            stakeType: 'ice_cream',
          },
        })),

      resetDraft: () =>
        set({
          draft: DEFAULT_CHALLENGE_CREATION_DRAFT,
        }),
    }),
    {
      name: 'challenge-creation-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        draft: state.draft,
      }),
    },
  ),
);
