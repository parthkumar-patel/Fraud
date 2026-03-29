import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { HubTabBadge, HubTabSlug } from '@/lib/hubTabs';

interface ChallengeHubStore {
  currentPackIdByUser: Record<string, string | null>;
  lastOpenedPackIdByUser: Record<string, string | null>;
  lastHubTabByPack: Record<string, HubTabSlug>;
  tabBadgesByPack: Record<string, Partial<Record<HubTabSlug, HubTabBadge>>>;
  setCurrentPack: (userId: string, packId: string) => void;
  clearCurrentPack: (userId: string) => void;
  setLastHubTab: (packId: string, tab: HubTabSlug) => void;
  setHubTabBadge: (packId: string, tab: HubTabSlug, badge: HubTabBadge | null) => void;
  clearHubTabBadges: (packId: string) => void;
}

export const useChallengeHubStore = create<ChallengeHubStore>()(
  persist(
    (set) => ({
      currentPackIdByUser: {},
      lastOpenedPackIdByUser: {},
      lastHubTabByPack: {},
      tabBadgesByPack: {},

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

      setHubTabBadge: (packId, tab, badge) =>
        set((state) => {
          const nextPackBadges = {
            ...(state.tabBadgesByPack[packId] ?? {}),
          };

          if (badge) {
            nextPackBadges[tab] = badge;
          } else {
            delete nextPackBadges[tab];
          }

          return {
            tabBadgesByPack: {
              ...state.tabBadgesByPack,
              [packId]: nextPackBadges,
            },
          };
        }),

      clearHubTabBadges: (packId) =>
        set((state) => ({
          tabBadgesByPack: {
            ...state.tabBadgesByPack,
            [packId]: {},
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
        tabBadgesByPack: state.tabBadgesByPack,
      }),
    },
  ),
);
