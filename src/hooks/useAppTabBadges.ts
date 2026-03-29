import { useMemo } from 'react';
import type { AppTabBadge, AppTabBadgeKey } from '@/store/appTabBadgeStore';
import { useAppTabBadgeStore } from '@/store/appTabBadgeStore';
import { useChallengeHubStore } from '@/store/challengeHubStore';
import { useAuthStore } from '@/store/authStore';
import { useMyPacks } from '@/hooks/useMyPacks';

type BadgeMap = Record<AppTabBadgeKey, AppTabBadge | null>;

const EMPTY_BADGES: BadgeMap = {
  challenges: null,
  hub: null,
  ranks: null,
  me: null,
};

function normalizeBadge(badge: AppTabBadge | null | undefined) {
  if (!badge) return null;

  const count = Math.max(0, Math.floor(badge.count ?? 0));
  if (count > 0) return { count };
  if (badge.dot) return { dot: true };
  return null;
}

export function useAppTabBadges() {
  const { user, isGuest } = useAuthStore();
  const packsQuery = useMyPacks();
  const tabBadgesByUser = useAppTabBadgeStore((state) => state.tabBadgesByUser);
  const setAppTabBadge = useAppTabBadgeStore((state) => state.setAppTabBadge);
  const clearAppTabBadge = useAppTabBadgeStore((state) => state.clearAppTabBadge);
  const tabBadgesByPack = useChallengeHubStore((state) => state.tabBadgesByPack);
  const storedBadges = useMemo(
    () => (user?.id ? (tabBadgesByUser[user.id] ?? EMPTY_BADGES) : EMPTY_BADGES),
    [tabBadgesByUser, user?.id],
  );

  const computedBadges = useMemo<BadgeMap>(() => {
    if (!user?.id || isGuest) {
      return EMPTY_BADGES;
    }

    const challengesUnread =
      packsQuery.data?.reduce((sum, pack) => sum + Math.max(pack.unreadCount ?? 0, 0), 0) ?? 0;

    const hubAggregate = Object.values(tabBadgesByPack).reduce(
      (acc, packBadges) => {
        const badge = packBadges.chat;
        if (!badge) return acc;

        return {
          count: acc.count + Math.max(badge.count ?? 0, 0),
          dot: acc.dot || !!badge.dot,
        };
      },
      { count: 0, dot: false },
    );

    return {
      challenges: challengesUnread > 0 ? { count: challengesUnread } : null,
      hub:
        hubAggregate.count > 0
          ? { count: hubAggregate.count }
          : hubAggregate.dot
            ? { dot: true }
            : null,
      ranks: null,
      me: null,
    };
  }, [isGuest, packsQuery.data, tabBadgesByPack, user?.id]);

  const badges = useMemo<BadgeMap>(
    () => ({
      challenges: normalizeBadge(storedBadges.challenges) ?? computedBadges.challenges,
      hub: normalizeBadge(storedBadges.hub) ?? computedBadges.hub,
      ranks: normalizeBadge(storedBadges.ranks),
      me: normalizeBadge(storedBadges.me),
    }),
    [computedBadges, storedBadges],
  );

  return {
    badges,
    setBadge: (tab: AppTabBadgeKey, badge: AppTabBadge | null) => {
      if (!user?.id) return;
      setAppTabBadge(user.id, tab, badge);
    },
    clearBadge: (tab: AppTabBadgeKey) => {
      if (!user?.id) return;
      clearAppTabBadge(user.id, tab);
    },
  };
}
