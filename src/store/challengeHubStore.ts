import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, persist } from 'zustand/middleware';

export type HubTabSlug = 'chat' | 'stats' | 'vault' | 'rules' | 'feed';

interface ChallengeHubStore {
  currentPackIdByUser: Record<string, string | null>;
  lastOpenedPackIdByUser: Record<string, string | null>;
  lastHubTabByPack: Record<string, HubTabSlug>;
  setCurrentPack: (userId: string, packId: string) => void;
  clearCurrentPack: (userId: string) => void;
  setLastHubTab: (packId: string, tab: HubTabSlug) => void;
}

export const useChallengeHubStore = create<ChallengeHubStore>()(
  persist(
    (set) => ({
      currentPackIdByUser: {},
      lastOpenedPackIdByUser: {},
      lastHubTabByPack: {},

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

      setLastHubTab: (packId, tab) =>
        set((state) => ({
          lastHubTabByPack: {
            ...state.lastHubTabByPack,
            [packId]: tab,
          },
        })),
    }),
    {
      name: 'challenge-hub-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        currentPackIdByUser: state.currentPackIdByUser,
        lastOpenedPackIdByUser: state.lastOpenedPackIdByUser,
        lastHubTabByPack: state.lastHubTabByPack,
      }),
    },
  ),
);
