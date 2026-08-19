import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/store/authStore';

type CombatLogRow = {
  id: string;
  challenge_id: string | null;
  event_type: string;
  xp_delta: number;
  score_delta: number;
  level_before: number | null;
  level_after: number | null;
  created_at: string | null;
  metadata: Record<string, unknown> | null;
  challenges: { name: string | null } | null;
};

type LegacyCombatLogRow = Omit<CombatLogRow, 'score_delta' | 'level_before' | 'level_after'>;

function isMissingColumnError(error: unknown, columnName: string) {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: string; message?: string };
  return candidate.code === '42703' && candidate.message?.includes(columnName) === true;
}

export interface CombatLogItem {
  id: string;
  title: string;
  subtitle: string;
  xpDelta: number;
  scoreDelta: number;
  isLevelUp: boolean;
  createdAt: string | null;
}

function getCombatCopy(row: CombatLogRow) {
  switch (row.event_type) {
    case 'email_verified':
      return {
        title: 'Verification reward earned',
        subtitle: 'Trust badge synced to your account.',
      };
    case 'session_verified':
      return {
        title: 'Verified session locked',
        subtitle: row.challenges?.name
          ? `${row.challenges.name} counted a clean session.`
          : 'Your latest clean session counted toward progression.',
      };
    default:
      return {
        title: 'Progress updated',
        subtitle: 'Your profile ledger recorded a progression event.',
      };
  }
}

export function useMyCombatLog() {
  const { user, isGuest } = useAuthStore();

  const query = useQuery<CombatLogItem[]>({
    queryKey: queryKeys.combatLog(user?.id),
    enabled: !!user?.id && !isGuest,
    staleTime: 20_000,
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      if (!user?.id) return [];

      const primaryRes = await supabase
        .from('user_xp_log')
        .select(
          'id, challenge_id, event_type, xp_delta, score_delta, level_before, level_after, created_at, metadata, challenges(name)',
        )
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);

      let rows: CombatLogRow[] = [];

      if (primaryRes.error) {
        if (!isMissingColumnError(primaryRes.error, 'score_delta')) {
          throw primaryRes.error;
        }

        const legacyRes = await supabase
          .from('user_xp_log')
          .select('id, challenge_id, event_type, xp_delta, created_at, metadata, challenges(name)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(20);

        if (legacyRes.error) throw legacyRes.error;

        rows = ((legacyRes.data ?? []) as LegacyCombatLogRow[]).map((row) => ({
          ...row,
          score_delta: 0,
          level_before: null,
          level_after: null,
        }));
      } else {
        rows = (primaryRes.data ?? []) as CombatLogRow[];
      }

      return rows.map((row) => {
        const copy = getCombatCopy(row);

        return {
          id: row.id,
          title: copy.title,
          subtitle: copy.subtitle,
          xpDelta: row.xp_delta,
          scoreDelta: row.score_delta,
          isLevelUp: (row.level_after ?? 0) > (row.level_before ?? 0),
          createdAt: row.created_at,
        } satisfies CombatLogItem;
      });
    },
  });

  return {
    ...query,
    isGuestLocked: isGuest || !user?.id,
    data: query.data ?? [],
  };
}
