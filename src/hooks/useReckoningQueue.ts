import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/store/authStore';
import {
  isMissingTableError,
  normalizePenaltyStatus,
  normalizePenaltyType,
  readPenaltyResolutionPayload,
} from '@/lib/penalties';

type QueuePenaltyRow = {
  id: string;
  status: string | null;
  penalty_type: string;
  review_notes: string | null;
  resolution_type: string | null;
  resolution_payload: Record<string, unknown> | null;
  resolution_submitted_at: string | null;
  fulfilled_at: string | null;
  created_at: string | null;
};

type QueueRow = {
  id: string;
  challenge_id: string;
  member_id: string;
  user_id: string;
  week_start: string;
  week_number: number;
  sessions_required: number;
  sessions_completed: number;
  sessions_missed: number;
  status: string;
  warning_at: string;
  warned_at: string | null;
  reckoning_at: string;
  penalty_id: string | null;
  created_at: string;
  processed_at: string | null;
  users: {
    display_name: string | null;
    username: string | null;
    avatar_url: string | null;
  } | null;
  penalties: QueuePenaltyRow | null;
};

export interface ReckoningQueueItem {
  id: string;
  challengeId: string;
  memberId: string;
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  weekStart: string;
  weekNumber: number;
  sessionsRequired: number;
  sessionsCompleted: number;
  sessionsMissed: number;
  status: 'queued' | 'warned' | 'processed' | 'dismissed';
  warningAt: string;
  warnedAt: string | null;
  reckoningAt: string;
  createdAt: string;
  processedAt: string | null;
  penalty: null | {
    id: string;
    status: ReturnType<typeof normalizePenaltyStatus>;
    penaltyType: ReturnType<typeof normalizePenaltyType>;
    reviewNotes: string | null;
    resolutionType: string | null;
    resolutionPayload: ReturnType<typeof readPenaltyResolutionPayload>;
    resolutionSubmittedAt: string | null;
    fulfilledAt: string | null;
    createdAt: string | null;
  };
}

export interface ReckoningQueueData {
  rows: ReckoningQueueItem[];
  queuedCount: number;
  warnedCount: number;
  processedCount: number;
  dismissedCount: number;
  migrationBlocked: boolean;
}

export function useReckoningQueue(challengeId: string | null) {
  const queryClient = useQueryClient();
  const { user, isGuest } = useAuthStore();

  const query = useQuery<ReckoningQueueData>({
    queryKey: queryKeys.reckoningQueue(challengeId),
    enabled: !!challengeId && !!user?.id && !isGuest,
    staleTime: 15_000,
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      if (!challengeId) {
        return {
          rows: [],
          queuedCount: 0,
          warnedCount: 0,
          processedCount: 0,
          dismissedCount: 0,
          migrationBlocked: false,
        };
      }

      const { data, error } = await supabase
        .from('sunday_reckoning_queue')
        .select(
          'id, challenge_id, member_id, user_id, week_start, week_number, sessions_required, sessions_completed, sessions_missed, status, warning_at, warned_at, reckoning_at, penalty_id, created_at, processed_at, users(display_name, username, avatar_url), penalties(id, status, penalty_type, review_notes, resolution_type, resolution_payload, resolution_submitted_at, fulfilled_at, created_at)',
        )
        .eq('challenge_id', challengeId)
        .order('week_start', { ascending: false })
        .order('sessions_missed', { ascending: false })
        .limit(50);

      if (error) {
        if (isMissingTableError(error, 'sunday_reckoning_queue')) {
          return {
            rows: [],
            queuedCount: 0,
            warnedCount: 0,
            processedCount: 0,
            dismissedCount: 0,
            migrationBlocked: true,
          };
        }

        throw error;
      }

      const rows = ((data ?? []) as QueueRow[]).map((row) => ({
        id: row.id,
        challengeId: row.challenge_id,
        memberId: row.member_id,
        userId: row.user_id,
        displayName:
          row.users?.display_name?.trim() || row.users?.username?.trim() || 'Pack member',
        avatarUrl: row.users?.avatar_url ?? null,
        weekStart: row.week_start,
        weekNumber: row.week_number,
        sessionsRequired: row.sessions_required,
        sessionsCompleted: row.sessions_completed,
        sessionsMissed: row.sessions_missed,
        status: row.status as ReckoningQueueItem['status'],
        warningAt: row.warning_at,
        warnedAt: row.warned_at,
        reckoningAt: row.reckoning_at,
        createdAt: row.created_at,
        processedAt: row.processed_at,
        penalty: row.penalties
          ? {
              id: row.penalties.id,
              status: normalizePenaltyStatus(row.penalties.status),
              penaltyType: normalizePenaltyType(row.penalties.penalty_type),
              reviewNotes: row.penalties.review_notes,
              resolutionType: row.penalties.resolution_type,
              resolutionPayload: readPenaltyResolutionPayload(
                row.penalties.resolution_payload as never,
              ),
              resolutionSubmittedAt: row.penalties.resolution_submitted_at,
              fulfilledAt: row.penalties.fulfilled_at,
              createdAt: row.penalties.created_at,
            }
          : null,
      }));

      return {
        rows,
        queuedCount: rows.filter((row) => row.status === 'queued').length,
        warnedCount: rows.filter((row) => row.status === 'warned').length,
        processedCount: rows.filter((row) => row.status === 'processed').length,
        dismissedCount: rows.filter((row) => row.status === 'dismissed').length,
        migrationBlocked: false,
      };
    },
  });

  useEffect(() => {
    if (!challengeId || !user?.id) return;

    const invalidate = () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reckoningQueue(challengeId) });
    };

    const queueChannel = supabase
      .channel(`reckoningQueue:${challengeId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'sunday_reckoning_queue',
          filter: `challenge_id=eq.${challengeId}`,
        },
        invalidate,
      )
      .subscribe();

    const penaltiesChannel = supabase
      .channel(`reckoningPenalties:${challengeId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'penalties',
          filter: `challenge_id=eq.${challengeId}`,
        },
        invalidate,
      )
      .subscribe();

    const membersChannel = supabase
      .channel(`reckoningMembers:${challengeId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'challenge_members',
          filter: `challenge_id=eq.${challengeId}`,
        },
        invalidate,
      )
      .subscribe();

    return () => {
      supabase.removeChannel(queueChannel);
      supabase.removeChannel(penaltiesChannel);
      supabase.removeChannel(membersChannel);
    };
  }, [challengeId, queryClient, user?.id]);

  return query;
}
