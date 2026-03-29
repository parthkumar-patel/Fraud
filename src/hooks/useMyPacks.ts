import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import {
  CHALLENGE_MEMBER_WITH_PACK_SELECT,
  type ChallengeMembershipWithPack,
  type PackSummary,
} from '@/lib/challengeData';
import { queryKeys } from '@/lib/queryKeys';
import { useChallengeHubStore } from '@/store/challengeHubStore';
import { useAuthStore } from '@/store/authStore';

type ChallengeMemberRole = 'admin' | 'member';
type ChallengeMemberFraudStatus = 'clean' | 'at_risk' | 'fraud' | null;

type MemberCountRow = {
  challenge_id: string;
  fraud_status: ChallengeMemberFraudStatus;
};

type ActiveSessionRow = {
  challenge_id: string;
};

type ProofActivityRow = {
  challenge_id: string;
  created_at: string | null;
};

export interface MyPackSummary extends PackSummary {
  memberRecordId: string;
  role: ChallengeMemberRole;
  sessionsCompleted: number;
  currentStreak: number;
  progress: number;
  memberCount: number;
  activeNowCount: number;
  atRiskCount: number;
  unreadCount: number;
  latestActivityAt: string | null;
  latestActivityHint: string;
  cadenceSummary: string;
  categoryLabel: string;
  memberHint: string;
  friendCount: number;
}

function describeDuration(type: PackSummary['duration_type']) {
  switch (type) {
    case 'monthly':
      return 'Monthly';
    case 'sprint_7':
      return '7 Day Sprint';
    case 'sprint_30':
      return '30 Day Grind';
    case 'weekly':
    default:
      return 'Weekly';
  }
}

function describePackCategory(pack: PackSummary) {
  if (pack.category?.trim()) return pack.category.trim();
  if (pack.duration_type === 'sprint_7') return '7 Day Sprint';
  if (pack.duration_type === 'sprint_30') return '30 Day Grind';
  if (pack.geofence_name?.toLowerCase().includes('ubc')) return 'University Pack';
  return 'Consistency Pack';
}

function formatLatestActivityHint(iso: string | null) {
  if (!iso) return 'No proof yet';
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMinutes = Math.max(1, Math.round(diffMs / 60_000));
  if (diffMinutes < 60) return `Updated ${diffMinutes}m ago`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `Updated ${diffHours}h ago`;
  const diffDays = Math.round(diffHours / 24);
  return `Updated ${diffDays}d ago`;
}

export function useMyPacks() {
  const { user, isGuest } = useAuthStore();
  const currentPackId = useChallengeHubStore((state) =>
    user?.id ? (state.currentPackIdByUser[user.id] ?? null) : null,
  );
  const lastOpenedPackId = useChallengeHubStore((state) =>
    user?.id ? (state.lastOpenedPackIdByUser[user.id] ?? null) : null,
  );
  const setCurrentPack = useChallengeHubStore((state) => state.setCurrentPack);
  const clearCurrentPack = useChallengeHubStore((state) => state.clearCurrentPack);

  const query = useQuery<MyPackSummary[]>({
    queryKey: queryKeys.challengesList(user?.id),
    enabled: !!user?.id && !isGuest,
    staleTime: 60_000,
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      if (!user?.id) return [];

      const { data: membershipsData, error: membershipsError } = await supabase
        .from('challenge_members')
        .select(CHALLENGE_MEMBER_WITH_PACK_SELECT)
        .eq('user_id', user.id)
        .order('joined_at', { ascending: false });

      if (membershipsError) throw membershipsError;

      const memberships = (membershipsData ?? []) as unknown as ChallengeMembershipWithPack[];
      const packs = memberships.flatMap((membership) =>
        membership.challenges
          ? [
              {
                membership,
                pack: membership.challenges,
              },
            ]
          : [],
      );

      if (packs.length === 0) return [];

      const challengeIds = packs.map(({ pack }) => pack.id);

      const [
        { data: memberCountsData, error: memberCountsError },
        { data: activeSessionsData, error: activeSessionsError },
        { data: proofsData, error: proofsError },
      ] = await Promise.all([
        supabase
          .from('challenge_members')
          .select('challenge_id, fraud_status')
          .in('challenge_id', challengeIds),
        supabase
          .from('geofence_sessions')
          .select('challenge_id')
          .eq('status', 'active')
          .in('challenge_id', challengeIds),
        supabase
          .from('proof_submissions')
          .select('challenge_id, created_at')
          .in('challenge_id', challengeIds)
          .order('created_at', { ascending: false }),
      ]);

      if (memberCountsError) throw memberCountsError;
      if (activeSessionsError) throw activeSessionsError;
      if (proofsError) throw proofsError;

      const memberCounts = new Map<string, number>();
      const atRiskCounts = new Map<string, number>();
      const activeNowCounts = new Map<string, number>();
      const latestProofAt = new Map<string, string | null>();

      for (const row of (memberCountsData ?? []) as MemberCountRow[]) {
        memberCounts.set(row.challenge_id, (memberCounts.get(row.challenge_id) ?? 0) + 1);
        if (row.fraud_status === 'at_risk') {
          atRiskCounts.set(row.challenge_id, (atRiskCounts.get(row.challenge_id) ?? 0) + 1);
        }
      }

      for (const row of (activeSessionsData ?? []) as ActiveSessionRow[]) {
        activeNowCounts.set(row.challenge_id, (activeNowCounts.get(row.challenge_id) ?? 0) + 1);
      }

      for (const row of (proofsData ?? []) as ProofActivityRow[]) {
        if (!latestProofAt.has(row.challenge_id)) {
          latestProofAt.set(row.challenge_id, row.created_at);
        }
      }

      const summaries = packs.map(({ membership, pack }) => {
        const latestActivityAt = latestProofAt.get(pack.id) ?? pack.updated_at ?? pack.created_at;
        const sessionsPerWeek = Math.max(pack.sessions_per_week ?? 0, 1);
        const sessionsCompleted = membership.sessions_completed ?? 0;
        const memberCount = memberCounts.get(pack.id) ?? 1;
        const progress = Math.min(1, Math.max(0, sessionsCompleted / sessionsPerWeek));
        return {
          ...pack,
          memberRecordId: membership.id,
          role: (membership.role ?? 'member') as ChallengeMemberRole,
          sessionsCompleted,
          currentStreak: membership.current_streak ?? 0,
          progress,
          memberCount,
          activeNowCount: activeNowCounts.get(pack.id) ?? 0,
          atRiskCount: atRiskCounts.get(pack.id) ?? 0,
          unreadCount: 0,
          latestActivityAt,
          latestActivityHint: formatLatestActivityHint(latestActivityAt),
          cadenceSummary: `${sessionsCompleted}/${sessionsPerWeek} sessions · ${pack.min_session_minutes} min minimum`,
          categoryLabel: describePackCategory(pack),
          memberHint: `${memberCount} ${memberCount === 1 ? 'member' : 'members'} inside`,
          friendCount: Math.min(memberCount, 3),
        } satisfies MyPackSummary;
      });

      summaries.sort((left, right) => {
        const leftActive = left.status === 'active' ? 1 : 0;
        const rightActive = right.status === 'active' ? 1 : 0;
        if (leftActive !== rightActive) return rightActive - leftActive;
        return (
          new Date(right.latestActivityAt ?? right.created_at ?? 0).getTime() -
          new Date(left.latestActivityAt ?? left.created_at ?? 0).getTime()
        );
      });

      return summaries;
    },
  });

  useEffect(() => {
    if (!user?.id) return;
    const availablePackIds = new Set((query.data ?? []).map((pack) => pack.id));

    if (availablePackIds.size === 0) {
      clearCurrentPack(user.id);
      return;
    }

    const preferredPackId =
      (currentPackId && availablePackIds.has(currentPackId) ? currentPackId : null) ??
      (lastOpenedPackId && availablePackIds.has(lastOpenedPackId) ? lastOpenedPackId : null) ??
      query.data?.[0]?.id ??
      null;

    if (preferredPackId && preferredPackId !== currentPackId) {
      setCurrentPack(user.id, preferredPackId);
    }
  }, [clearCurrentPack, currentPackId, lastOpenedPackId, query.data, setCurrentPack, user?.id]);

  const resolvedCurrentPack =
    query.data?.find((pack) => pack.id === currentPackId) ??
    query.data?.find((pack) => pack.id === lastOpenedPackId) ??
    query.data?.[0] ??
    null;

  return {
    ...query,
    packs: query.data ?? [],
    currentPack: resolvedCurrentPack,
    currentPackId: resolvedCurrentPack?.id ?? null,
    setCurrentPack: (packId: string) => {
      if (!user?.id) return;
      setCurrentPack(user.id, packId);
    },
    describeDuration,
  };
}
