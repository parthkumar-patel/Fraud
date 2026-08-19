import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/store/authStore';
import { useMyPacks } from '@/hooks/useMyPacks';
import { getTierForLevel, getTitleForLevel } from '@/lib/progression';

export type RanksScope = 'my_pack' | 'ubc_wide';

type LeaderboardUserRow = {
  id: string;
  username: string;
  display_name: string;
  nickname: string | null;
  avatar_url: string | null;
  fraud_score: number | null;
  level: number | null;
  tier: string | null;
  title: string | null;
  xp: number | null;
  total_sessions: number | null;
};

type PackMemberRankRow = {
  user_id: string;
  sessions_completed: number | null;
  current_streak: number | null;
  joined_at: string | null;
  users: LeaderboardUserRow | null;
};

type RankSnapshotRow = {
  user_id: string;
  rank: number;
  xp: number;
  tier: string;
  fraud_count: number | null;
  users: LeaderboardUserRow | null;
};

type MemberAggregateRow = {
  user_id: string;
  current_streak: number | null;
  sessions_completed: number | null;
};

export interface LeaderboardRow {
  rank: number;
  userId: string;
  displayName: string;
  username: string;
  nickname: string | null;
  avatarUrl: string | null;
  fraudScore: number;
  level: number;
  tier: string;
  title: string;
  currentStreak: number;
  sessionsCompleted: number;
  isCurrentUser: boolean;
}

export interface RanksScreenData {
  rows: LeaderboardRow[];
  podiumRows: LeaderboardRow[];
  visibleRows: LeaderboardRow[];
  currentUserRow: LeaderboardRow | null;
  currentUserOutsideVisibleRows: boolean;
  source: 'pack_live' | 'rank_snapshot' | 'users_fallback';
  packId: string | null;
  packName: string | null;
  totalCount: number;
}

function normalizeIdentity(user: LeaderboardUserRow | null, fallbackUserId: string) {
  const displayName = user?.display_name?.trim() || user?.username?.trim() || 'Pack Member';
  const username = user?.username?.trim() || `user_${fallbackUserId.slice(0, 6)}`;
  const level = Math.max(1, user?.level ?? 1);

  return {
    displayName,
    username,
    nickname: user?.nickname?.trim() || null,
    avatarUrl: user?.avatar_url ?? null,
    fraudScore: Math.max(0, user?.fraud_score ?? 0),
    level,
    tier: user?.tier ?? getTierForLevel(level),
    title: user?.title ?? getTitleForLevel(level),
    totalSessions: Math.max(0, user?.total_sessions ?? 0),
  };
}

function sortPackRows(left: LeaderboardRow, right: LeaderboardRow) {
  if (left.fraudScore !== right.fraudScore) return right.fraudScore - left.fraudScore;
  if (left.sessionsCompleted !== right.sessionsCompleted) {
    return right.sessionsCompleted - left.sessionsCompleted;
  }
  if (left.currentStreak !== right.currentStreak) return right.currentStreak - left.currentStreak;
  return left.username.localeCompare(right.username);
}

function sortWideFallbackUsers(left: LeaderboardUserRow, right: LeaderboardUserRow) {
  const leftFraud = left.fraud_score ?? 0;
  const rightFraud = right.fraud_score ?? 0;
  if (leftFraud !== rightFraud) return rightFraud - leftFraud;

  const leftXp = left.xp ?? 0;
  const rightXp = right.xp ?? 0;
  if (leftXp !== rightXp) return rightXp - leftXp;

  const leftSessions = left.total_sessions ?? 0;
  const rightSessions = right.total_sessions ?? 0;
  if (leftSessions !== rightSessions) return rightSessions - leftSessions;

  return (left.username ?? '').localeCompare(right.username ?? '');
}

function buildMemberStats(rows: MemberAggregateRow[]) {
  const byUser = new Map<string, { currentStreak: number; sessionsCompleted: number }>();

  for (const row of rows) {
    const current = byUser.get(row.user_id) ?? { currentStreak: 0, sessionsCompleted: 0 };
    byUser.set(row.user_id, {
      currentStreak: Math.max(current.currentStreak, row.current_streak ?? 0),
      sessionsCompleted: current.sessionsCompleted + Math.max(0, row.sessions_completed ?? 0),
    });
  }

  return byUser;
}

async function fetchWideMemberStats(userIds: string[]) {
  if (userIds.length === 0)
    return new Map<string, { currentStreak: number; sessionsCompleted: number }>();

  const { data, error } = await supabase
    .from('challenge_members')
    .select('user_id, current_streak, sessions_completed')
    .in('user_id', userIds);

  if (error) throw error;
  return buildMemberStats((data ?? []) as MemberAggregateRow[]);
}

export function useRanksScreenData(scope: RanksScope) {
  const { user, isGuest } = useAuthStore();
  const { currentPack } = useMyPacks();

  const query = useQuery<RanksScreenData>({
    queryKey: queryKeys.ranks(scope, user?.id, currentPack?.id ?? null),
    enabled: !!user?.id && !isGuest && (scope === 'ubc_wide' || !!currentPack?.id),
    staleTime: 20_000,
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      if (!user?.id) {
        return {
          rows: [],
          podiumRows: [],
          visibleRows: [],
          currentUserRow: null,
          currentUserOutsideVisibleRows: false,
          source: 'users_fallback',
          packId: null,
          packName: null,
          totalCount: 0,
        };
      }

      if (scope === 'my_pack') {
        if (!currentPack?.id) {
          return {
            rows: [],
            podiumRows: [],
            visibleRows: [],
            currentUserRow: null,
            currentUserOutsideVisibleRows: false,
            source: 'pack_live',
            packId: null,
            packName: null,
            totalCount: 0,
          };
        }

        const { data, error } = await supabase
          .from('challenge_members')
          .select(
            'user_id, sessions_completed, current_streak, joined_at, users(id, username, display_name, nickname, avatar_url, fraud_score, level, tier, title, xp, total_sessions)',
          )
          .eq('challenge_id', currentPack.id);

        if (error) throw error;

        const rows = ((data ?? []) as PackMemberRankRow[])
          .map((row) => {
            const identity = normalizeIdentity(row.users, row.user_id);

            return {
              rank: 0,
              userId: row.user_id,
              displayName: identity.displayName,
              username: identity.username,
              nickname: identity.nickname,
              avatarUrl: identity.avatarUrl,
              fraudScore: identity.fraudScore,
              level: identity.level,
              tier: identity.tier,
              title: identity.title,
              currentStreak: Math.max(0, row.current_streak ?? 0),
              sessionsCompleted: Math.max(0, row.sessions_completed ?? 0),
              isCurrentUser: row.user_id === user.id,
            } satisfies LeaderboardRow;
          })
          .sort(sortPackRows)
          .map((row, index) => ({ ...row, rank: index + 1 }));

        const currentUserRow = rows.find((row) => row.isCurrentUser) ?? null;
        const visibleRows = rows.slice(3, 10);

        return {
          rows,
          podiumRows: rows.slice(0, 3),
          visibleRows,
          currentUserRow,
          currentUserOutsideVisibleRows: !!currentUserRow && currentUserRow.rank > 10,
          source: 'pack_live',
          packId: currentPack.id,
          packName: currentPack.name,
          totalCount: rows.length,
        };
      }

      const snapshotResult = await supabase
        .from('ranks')
        .select(
          'user_id, rank, xp, tier, fraud_count, users(id, username, display_name, nickname, avatar_url, fraud_score, level, tier, title, xp, total_sessions)',
        )
        .eq('period', 'alltime')
        .order('rank', { ascending: true });

      if (snapshotResult.error) throw snapshotResult.error;

      const snapshotRows = (snapshotResult.data ?? []) as RankSnapshotRow[];
      const hasSnapshotCurrentUser = snapshotRows.some((row) => row.user_id === user.id);

      if (snapshotRows.length > 0 && hasSnapshotCurrentUser) {
        const memberStats = await fetchWideMemberStats(snapshotRows.map((row) => row.user_id));

        const rows = snapshotRows.map((row) => {
          const identity = normalizeIdentity(row.users, row.user_id);
          const stats = memberStats.get(row.user_id) ?? {
            currentStreak: 0,
            sessionsCompleted: identity.totalSessions,
          };

          return {
            rank: row.rank,
            userId: row.user_id,
            displayName: identity.displayName,
            username: identity.username,
            nickname: identity.nickname,
            avatarUrl: identity.avatarUrl,
            fraudScore: identity.fraudScore,
            level: identity.level,
            tier: row.tier || identity.tier,
            title: identity.title,
            currentStreak: stats.currentStreak,
            sessionsCompleted: stats.sessionsCompleted,
            isCurrentUser: row.user_id === user.id,
          } satisfies LeaderboardRow;
        });

        const currentUserRow = rows.find((row) => row.isCurrentUser) ?? null;
        const visibleRows = rows.slice(3, 10);

        return {
          rows,
          podiumRows: rows.slice(0, 3),
          visibleRows,
          currentUserRow,
          currentUserOutsideVisibleRows: !!currentUserRow && currentUserRow.rank > 10,
          source: 'rank_snapshot',
          packId: currentPack?.id ?? null,
          packName: currentPack?.name ?? null,
          totalCount: rows.length,
        };
      }

      const { data: fallbackUsers, error: fallbackError } = await supabase
        .from('users')
        .select(
          'id, username, display_name, nickname, avatar_url, fraud_score, level, tier, title, xp, total_sessions',
        )
        .order('fraud_score', { ascending: false, nullsFirst: false })
        .order('xp', { ascending: false, nullsFirst: false })
        .order('total_sessions', { ascending: false, nullsFirst: false })
        .order('username', { ascending: true });

      if (fallbackError) throw fallbackError;

      const sortedUsers = [...((fallbackUsers ?? []) as LeaderboardUserRow[])].sort(
        sortWideFallbackUsers,
      );
      const memberStats = await fetchWideMemberStats(sortedUsers.map((row) => row.id));
      const rows = sortedUsers.map((row, index) => {
        const identity = normalizeIdentity(row, row.id);
        const stats = memberStats.get(row.id) ?? {
          currentStreak: 0,
          sessionsCompleted: identity.totalSessions,
        };

        return {
          rank: index + 1,
          userId: row.id,
          displayName: identity.displayName,
          username: identity.username,
          nickname: identity.nickname,
          avatarUrl: identity.avatarUrl,
          fraudScore: identity.fraudScore,
          level: identity.level,
          tier: identity.tier,
          title: identity.title,
          currentStreak: stats.currentStreak,
          sessionsCompleted: stats.sessionsCompleted,
          isCurrentUser: row.id === user.id,
        } satisfies LeaderboardRow;
      });

      const currentUserRow = rows.find((row) => row.isCurrentUser) ?? null;
      const visibleRows = rows.slice(3, 10);

      return {
        rows,
        podiumRows: rows.slice(0, 3),
        visibleRows,
        currentUserRow,
        currentUserOutsideVisibleRows: !!currentUserRow && currentUserRow.rank > 10,
        source: 'users_fallback',
        packId: currentPack?.id ?? null,
        packName: currentPack?.name ?? null,
        totalCount: rows.length,
      };
    },
  });

  return {
    ...query,
    isGuestLocked: isGuest || !user?.id,
    isPackUnavailable: scope === 'my_pack' && !currentPack?.id,
    data:
      query.data ??
      ({
        rows: [],
        podiumRows: [],
        visibleRows: [],
        currentUserRow: null,
        currentUserOutsideVisibleRows: false,
        source: scope === 'my_pack' ? 'pack_live' : 'users_fallback',
        packId: currentPack?.id ?? null,
        packName: currentPack?.name ?? null,
        totalCount: 0,
      } satisfies RanksScreenData),
    currentPack,
  };
}
