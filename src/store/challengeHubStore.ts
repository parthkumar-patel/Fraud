import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, persist } from 'zustand/middleware';

interface ChallengeHubStore {
  currentPackIdByUser: Record<string, string | null>;
  lastOpenedPackIdByUser: Record<string, string | null>;
  setCurrentPack: (userId: string, packId: string) => void;
  clearCurrentPack: (userId: string) => void;
}

export const useChallengeHubStore = create<ChallengeHubStore>()(
  persist(
    (set) => ({
      currentPackIdByUser: {},
      lastOpenedPackIdByUser: {},

      setCurrentPack: (userId, packId) =>
        set((state) => ({
          currentPackIdByUser: {
            ...state.currentPackIdByUser,
            [userId]: packId,
          },
          lastOpenedPackIdByUser: {
            ...state.lastOpenedPackIdByUser,
            [userId]: packId,
          },
        })),

      clearCurrentPack: (userId) =>
        set((state) => ({
          currentPackIdByUser: {
            ...state.currentPackIdByUser,
            [userId]: null,
          },
        })),
    }),
    {
      name: 'challenge-hub-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        currentPackIdByUser: state.currentPackIdByUser,
        lastOpenedPackIdByUser: state.lastOpenedPackIdByUser,
      }),
    },
  ),
);
