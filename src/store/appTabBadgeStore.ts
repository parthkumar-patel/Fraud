import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, persist } from 'zustand/middleware';

export type AppTabBadgeKey = 'challenges' | 'hub' | 'ranks' | 'me';

export interface AppTabBadge {
  count?: number;
  dot?: boolean;
}

interface AppTabBadgeStore {
  tabBadgesByUser: Record<string, Partial<Record<AppTabBadgeKey, AppTabBadge>>>;
  setAppTabBadge: (userId: string, tab: AppTabBadgeKey, badge: AppTabBadge | null) => void;
  clearAppTabBadge: (userId: string, tab: AppTabBadgeKey) => void;
  clearAppTabBadges: (userId: string) => void;
}

export const useAppTabBadgeStore = create<AppTabBadgeStore>()(
  persist(
    (set) => ({
      tabBadgesByUser: {},
      setAppTabBadge: (userId, tab, badge) =>
        set((state) => {
          const nextBadges = { ...(state.tabBadgesByUser[userId] ?? {}) };

          if (badge) {
            nextBadges[tab] = badge;
          } else {
            delete nextBadges[tab];
          }

          return {
            tabBadgesByUser: {
              ...state.tabBadgesByUser,
              [userId]: nextBadges,
            },
          };
        }),
      clearAppTabBadge: (userId, tab) =>
        set((state) => {
          const nextBadges = { ...(state.tabBadgesByUser[userId] ?? {}) };
          delete nextBadges[tab];

          return {
            tabBadgesByUser: {
              ...state.tabBadgesByUser,
              [userId]: nextBadges,
            },
          };
        }),
      clearAppTabBadges: (userId) =>
        set((state) => ({
          tabBadgesByUser: {
            ...state.tabBadgesByUser,
            [userId]: {},
          },
        })),
    }),
    {
      name: 'app-tab-badge-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        tabBadgesByUser: state.tabBadgesByUser,
      }),
    },
  ),
);
