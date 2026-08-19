import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/store/authStore';
import { useMyPacks } from '@/hooks/useMyPacks';
import {
  formatCurrencyCents,
  formatPercentileLabel,
  formatRankLabel,
  getTierForLevel,
  getTitleForLevel,
} from '@/lib/progression';

type ProfileUserRow = {
  id: string;
  display_name: string;
  username: string;
  nickname: string | null;
  avatar_url: string | null;
  fraud_score: number | null;
  xp: number | null;
  level: number | null;
  tier: string | null;
  title: string | null;
  global_rank: number | null;
  total_earned_cents: number | null;
  total_sessions: number | null;
  total_frauds: number | null;
  total_challenges: number | null;
};

type WrappedStatsRow = {
  year: number;
  best_streak: number | null;
  total_sessions: number | null;
  total_frauds: number | null;
  total_xp_earned: number | null;
  top_challenge_id: string | null;
  top_challenge_streak: number | null;
  challenges: { name: string | null } | null;
};

type RecentMovementRow = {
  event_type: string;
  xp_delta: number;
  score_delta: number;
  created_at: string | null;
};

type LegacyRecentMovementRow = Omit<RecentMovementRow, 'score_delta'>;

function isMissingColumnError(error: unknown, columnName: string) {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: string; message?: string };
  return candidate.code === '42703' && candidate.message?.includes(columnName) === true;
}

export interface MyProfileSummary {
  displayName: string;
  username: string;
  nickname: string | null;
  avatarUrl: string | null;
  fraudScore: number;
  xp: number;
  level: number;
  tier: string;
  title: string;
  globalRank: number | null;
  globalRankLabel: string;
  globalRankPercentileLabel: string | null;
  totalEarnedCents: number;
  totalEarnedLabel: string;
  totalSessions: number;
  totalFrauds: number;
  totalChallenges: number;
  currentPack: {
    id: string;
    name: string;
    role: 'admin' | 'member';
    cadenceSummary: string;
    sessionsCompleted: number;
    sessionsRequired: number;
    currentStreak: number;
    progress: number;
  } | null;
  wrapped: {
    hasWrapped: boolean;
    year: number;
    headline: string;
    body: string;
  };
  recentMovement: {
    label: string;
    createdAt: string | null;
  } | null;
}

function getMovementLabel(row: RecentMovementRow | null) {
  if (!row) return null;

  switch (row.event_type) {
    case 'email_verified':
      return `Email verified · +${row.xp_delta} XP`;
    case 'session_verified':
      return `Verified session · +${row.score_delta} score`;
    default:
      return `Progress updated · +${row.xp_delta} XP`;
  }
}

export function useMyProfileSummary() {
  const { user, isGuest } = useAuthStore();
  const { currentPack } = useMyPacks();

  const query = useQuery<MyProfileSummary>({
    queryKey: queryKeys.meProfile(user?.id),
    enabled: !!user?.id && !isGuest,
    staleTime: 20_000,
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      if (!user?.id) {
        throw new Error('Profile summary requires an authenticated user.');
      }

      const currentYear = new Date().getFullYear();

      const [profileRes, wrappedRes, rankSnapshotRes, totalUsersRes] = await Promise.all([
        supabase
          .from('users')
          .select(
            'id, display_name, username, nickname, avatar_url, fraud_score, xp, level, tier, title, global_rank, total_earned_cents, total_sessions, total_frauds, total_challenges',
          )
          .eq('id', user.id)
          .single(),
        supabase
          .from('wrapped_stats')
          .select(
            'year, best_streak, total_sessions, total_frauds, total_xp_earned, top_challenge_id, top_challenge_streak, challenges:challenges(name)',
          )
          .eq('user_id', user.id)
          .eq('year', currentYear)
          .maybeSingle(),
        supabase
          .from('ranks')
          .select('rank')
          .eq('user_id', user.id)
          .eq('period', 'alltime')
          .maybeSingle(),
        supabase.from('users').select('id', { count: 'exact', head: true }),
      ]);

      const movementRes = await supabase
        .from('user_xp_log')
        .select('event_type, xp_delta, score_delta, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (profileRes.error) throw profileRes.error;
      if (wrappedRes.error) throw wrappedRes.error;
      if (rankSnapshotRes.error) throw rankSnapshotRes.error;

      let recentMovementRow: RecentMovementRow | null = null;

      if (movementRes.error) {
        if (!isMissingColumnError(movementRes.error, 'score_delta')) {
          throw movementRes.error;
        }

        const legacyMovementRes = await supabase
          .from('user_xp_log')
          .select('event_type, xp_delta, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (legacyMovementRes.error) throw legacyMovementRes.error;

        const legacyMovement = legacyMovementRes.data as LegacyRecentMovementRow | null;
        recentMovementRow = legacyMovement
          ? {
              ...legacyMovement,
              score_delta: 0,
            }
          : null;
      } else {
        recentMovementRow = movementRes.data as RecentMovementRow | null;
      }

      const profile = profileRes.data as ProfileUserRow;
      const safeLevel = Math.max(1, profile.level ?? 1);
      const tier = profile.tier ?? getTierForLevel(safeLevel);
      const title = profile.title ?? getTitleForLevel(safeLevel);

      let globalRank = profile.global_rank ?? rankSnapshotRes.data?.rank ?? null;
      const totalUsers = totalUsersRes.count ?? null;

      if (!globalRank) {
        const { data: fallbackUsers, error: fallbackError } = await supabase
          .from('users')
          .select('id, fraud_score, xp, total_sessions, username')
          .order('fraud_score', { ascending: false, nullsFirst: false })
          .order('xp', { ascending: false, nullsFirst: false })
          .order('total_sessions', { ascending: false, nullsFirst: false })
          .order('username', { ascending: true });

        if (fallbackError) throw fallbackError;

        const rankIndex = (fallbackUsers ?? []).findIndex((row) => row.id === user.id);
        globalRank = rankIndex === -1 ? null : rankIndex + 1;
      }

      const wrappedRow = wrappedRes.data as WrappedStatsRow | null;
      const wrapped = wrappedRow
        ? {
            hasWrapped: true,
            year: wrappedRow.year,
            headline: `Monthly wrapped is ready`,
            body: wrappedRow.challenges?.name
              ? `${wrappedRow.total_sessions ?? 0} sessions, ${wrappedRow.best_streak ?? 0} day best streak, top pack ${wrappedRow.challenges.name}.`
              : `${wrappedRow.total_sessions ?? 0} sessions, ${wrappedRow.total_frauds ?? 0} fraud calls, and ${wrappedRow.total_xp_earned ?? 0} XP earned.`,
          }
        : {
            hasWrapped: false,
            year: currentYear,
            headline: 'Monthly wrapped is almost ready',
            body: 'Keep stacking verified sessions and the recap card will unlock automatically.',
          };

      return {
        displayName: profile.display_name,
        username: profile.username,
        nickname: profile.nickname,
        avatarUrl: profile.avatar_url,
        fraudScore: Math.max(0, profile.fraud_score ?? 0),
        xp: Math.max(0, profile.xp ?? 0),
        level: safeLevel,
        tier,
        title,
        globalRank,
        globalRankLabel: formatRankLabel(globalRank),
        globalRankPercentileLabel: formatPercentileLabel(globalRank, totalUsers),
        totalEarnedCents: Math.max(0, profile.total_earned_cents ?? 0),
        totalEarnedLabel: formatCurrencyCents(profile.total_earned_cents),
        totalSessions: Math.max(0, profile.total_sessions ?? 0),
        totalFrauds: Math.max(0, profile.total_frauds ?? 0),
        totalChallenges: Math.max(0, profile.total_challenges ?? 0),
        currentPack: currentPack
          ? {
              id: currentPack.id,
              name: currentPack.name,
              role: currentPack.role,
              cadenceSummary: currentPack.cadenceSummary,
              sessionsCompleted: currentPack.sessionsCompleted,
              sessionsRequired: Math.max(1, currentPack.sessions_per_week ?? 1),
              currentStreak: currentPack.currentStreak,
              progress: currentPack.progress,
            }
          : null,
        wrapped,
        recentMovement: recentMovementRow
          ? {
              label: getMovementLabel(recentMovementRow) ?? 'Progress updated',
              createdAt: recentMovementRow.created_at,
            }
          : null,
      };
    },
  });

  return {
    ...query,
    isGuestLocked: isGuest || !user?.id,
  };
}
