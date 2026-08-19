import { createContext, useContext, useEffect, useMemo } from 'react';
import type { PropsWithChildren } from 'react';
import { useChallengeHubStore } from '@/store/challengeHubStore';
import { useHubVaultSignal } from '@/hooks/useHubVaultSignal';
import { useMyActivePenalty } from '@/hooks/useMyActivePenalty';
import { useMyPacks, type MyPackSummary } from '@/hooks/useMyPacks';
import { useReckoningQueue } from '@/hooks/useReckoningQueue';
import { useAuthStore } from '@/store/authStore';
import { useProofStore } from '@/store/proofStore';
import type { HubTabBadge, HubTabSlug } from '@/lib/hubTabs';

const EMPTY_TAB_BADGES: Partial<Record<HubTabSlug, HubTabBadge>> = {};

interface HubPackCapabilities {
  canEditRules: boolean;
  canModerateFraud: boolean;
  canUploadVault: boolean;
  canPinVault: boolean;
  canViewStats: boolean;
}

interface HubPackContextValue {
  packId: string;
  pack: MyPackSummary | null;
  isLoading: boolean;
  isError: boolean;
  errorMessage: string | null;
  isAdmin: boolean;
  capabilities: HubPackCapabilities;
  lastHubTab: HubTabSlug;
  tabBadges: Partial<Record<HubTabSlug, HubTabBadge>>;
  vaultAssetCount: number;
  setLastHubTab: (tab: HubTabSlug) => void;
  setTabBadge: (tab: HubTabSlug, badge: HubTabBadge | null) => void;
  clearTabBadges: () => void;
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
  const storedTabBadges = useChallengeHubStore(
    (state) => state.tabBadgesByPack[packId] ?? EMPTY_TAB_BADGES,
  );
  const setHubTabBadge = useChallengeHubStore((state) => state.setHubTabBadge);
  const clearHubTabBadges = useChallengeHubStore((state) => state.clearHubTabBadges);
  const activeSessionChallengeId = useProofStore((state) => state.activeSessionChallengeId);
  const pendingWorkoutPhotos = useProofStore((state) => state.pendingWorkoutPhotos);
  const vaultSignal = useHubVaultSignal(packId);
  const activePenaltyQuery = useMyActivePenalty(packId);

  const pack = packsQuery.packs.find((item) => item.id === packId) ?? null;
  const reckoningQueueQuery = useReckoningQueue(pack?.role === 'admin' ? packId : null);

  useEffect(() => {
    if (user?.id && pack?.id) {
      setCurrentPack(user.id, pack.id);
    }
  }, [pack?.id, setCurrentPack, user?.id]);

  const capabilities = useMemo<HubPackCapabilities>(
    () => ({
      canEditRules: pack?.role === 'admin',
      canModerateFraud: pack?.role === 'admin',
      canUploadVault: !!pack,
      canPinVault: pack?.role === 'admin',
      canViewStats: !!pack,
    }),
    [pack],
  );

  const tabBadges = useMemo<Partial<Record<HubTabSlug, HubTabBadge>>>(() => {
    const baseBadges: Partial<Record<HubTabSlug, HubTabBadge>> = {};

    if ((pack?.unreadCount ?? 0) > 0) {
      baseBadges.chat = { count: pack?.unreadCount ?? 0 };
    }

    if (activeSessionChallengeId === packId && pendingWorkoutPhotos.length > 0) {
      baseBadges.feed = { count: pendingWorkoutPhotos.length };
    }

    if ((pack?.atRiskCount ?? 0) > 0 && pack?.role === 'admin') {
      baseBadges.rules = { dot: true };
    }

    if (
      (reckoningQueueQuery.data?.queuedCount ?? 0) > 0 ||
      (reckoningQueueQuery.data?.warnedCount ?? 0) > 0
    ) {
      baseBadges.rules = { dot: true };
    }

    if (activePenaltyQuery.data) {
      baseBadges.rules = { dot: true };
    }

    return {
      ...baseBadges,
      ...storedTabBadges,
    };
  }, [
    activeSessionChallengeId,
    pack?.atRiskCount,
    pack?.role,
    pack?.unreadCount,
    packId,
    pendingWorkoutPhotos.length,
    activePenaltyQuery.data,
    reckoningQueueQuery.data?.queuedCount,
    reckoningQueueQuery.data?.warnedCount,
    storedTabBadges,
  ]);

  const value = useMemo<HubPackContextValue>(
    () => ({
      packId,
      pack,
      isLoading: packsQuery.isLoading,
      isError: packsQuery.isError,
      errorMessage: packsQuery.error instanceof Error ? packsQuery.error.message : null,
      isAdmin: pack?.role === 'admin',
      capabilities,
      lastHubTab,
      tabBadges,
      vaultAssetCount: vaultSignal.assetCount,
      setLastHubTab: (tab) => persistLastHubTab(packId, tab),
      setTabBadge: (tab, badge) => setHubTabBadge(packId, tab, badge),
      clearTabBadges: () => clearHubTabBadges(packId),
    }),
    [
      capabilities,
      clearHubTabBadges,
      lastHubTab,
      pack,
      packId,
      packsQuery.error,
      packsQuery.isError,
      packsQuery.isLoading,
      persistLastHubTab,
      setHubTabBadge,
      tabBadges,
      vaultSignal.assetCount,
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
