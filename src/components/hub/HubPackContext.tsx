import { createContext, useContext, useEffect, useMemo } from 'react';
import type { PropsWithChildren } from 'react';
import { useChallengeHubStore, type HubTabSlug } from '@/store/challengeHubStore';
import { useMyPacks, type MyPackSummary } from '@/hooks/useMyPacks';
import { useAuthStore } from '@/store/authStore';

interface HubPackContextValue {
  packId: string;
  pack: MyPackSummary | null;
  isLoading: boolean;
  isError: boolean;
  errorMessage: string | null;
  isAdmin: boolean;
  lastHubTab: HubTabSlug;
  setLastHubTab: (tab: HubTabSlug) => void;
}

const HubPackContext = createContext<HubPackContextValue | null>(null);

export function HubPackProvider({
  packId,
  children,
}: PropsWithChildren<{
  packId: string;
}>) {
  const { user } = useAuthStore();
  const packsQuery = useMyPacks();
  const setCurrentPack = useChallengeHubStore((state) => state.setCurrentPack);
  const lastHubTab = useChallengeHubStore((state) => state.lastHubTabByPack[packId] ?? 'chat');
  const persistLastHubTab = useChallengeHubStore((state) => state.setLastHubTab);

  const pack = packsQuery.packs.find((item) => item.id === packId) ?? null;

  useEffect(() => {
    if (user?.id && pack?.id) {
      setCurrentPack(user.id, pack.id);
    }
  }, [pack?.id, setCurrentPack, user?.id]);

  const value = useMemo<HubPackContextValue>(
    () => ({
      packId,
      pack,
      isLoading: packsQuery.isLoading,
      isError: packsQuery.isError,
      errorMessage: packsQuery.error instanceof Error ? packsQuery.error.message : null,
      isAdmin: pack?.role === 'admin',
      lastHubTab,
      setLastHubTab: (tab) => persistLastHubTab(packId, tab),
    }),
    [
      lastHubTab,
      pack,
      packId,
      packsQuery.error,
      packsQuery.isError,
      packsQuery.isLoading,
      persistLastHubTab,
    ],
  );

  return <HubPackContext.Provider value={value}>{children}</HubPackContext.Provider>;
}

export function useHubPackContext() {
  const context = useContext(HubPackContext);
  if (!context) {
    throw new Error('useHubPackContext must be used inside HubPackProvider');
  }
  return context;
}
