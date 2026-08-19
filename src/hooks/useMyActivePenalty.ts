import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/store/authStore';
import {
  formatPenaltyShortfall,
  getPenaltyPrompt,
  getPenaltyStatusLabel,
  getPenaltySubmissionSummary,
  getPenaltyTypeLabel,
  isActivePenaltyStatus,
  isMissingColumnError,
  normalizePenaltyStatus,
  normalizePenaltyType,
  readPenaltyResolutionPayload,
} from '@/lib/penalties';

type PenaltyChallengeRow = {
  name: string | null;
  stake_type: string;
  stake_description: string | null;
};

type PenaltyRow = {
  id: string;
  challenge_id: string;
  user_id: string;
  member_id: string | null;
  week_number: number;
  week_start: string;
  sessions_required: number;
  sessions_completed: number;
  sessions_missed: number;
  penalty_type: string;
  penalty_description: string | null;
  status: string | null;
  created_at: string | null;
  fulfilled_at: string | null;
  review_notes: string | null;
  resolution_type: string | null;
  resolution_payload: Record<string, unknown> | null;
  resolution_submitted_at: string | null;
  challenges: PenaltyChallengeRow | null;
};

type LegacyPenaltyRow = Omit<
  PenaltyRow,
  'resolution_type' | 'resolution_payload' | 'resolution_submitted_at'
>;

export interface ActivePenalty {
  id: string;
  challengeId: string;
  challengeName: string;
  weekNumber: number;
  weekStart: string;
  penaltyType: ReturnType<typeof normalizePenaltyType>;
  penaltyLabel: string;
  status: ReturnType<typeof normalizePenaltyStatus>;
  statusLabel: string;
  description: string;
  prompt: string;
  shortfallLabel: string;
  sessionsRequired: number;
  sessionsCompleted: number;
  sessionsMissed: number;
  reviewNotes: string | null;
  resolutionType: string | null;
  resolutionPayload: ReturnType<typeof readPenaltyResolutionPayload>;
  resolutionSubmittedAt: string | null;
  resolutionSummary: string | null;
  createdAt: string | null;
  fulfilledAt: string | null;
}

export function useMyActivePenalty(challengeId: string | null = null) {
  const queryClient = useQueryClient();
  const { user, isGuest } = useAuthStore();

  const query = useQuery<ActivePenalty | null>({
    queryKey: queryKeys.activePenalty(user?.id, challengeId),
    enabled: !!user?.id && !isGuest,
    staleTime: 20_000,
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      if (!user?.id) return null;

      let queryBuilder = supabase
        .from('penalties')
        .select(
          'id, challenge_id, user_id, member_id, week_number, week_start, sessions_required, sessions_completed, sessions_missed, penalty_type, penalty_description, status, created_at, fulfilled_at, review_notes, resolution_type, resolution_payload, resolution_submitted_at, challenges(name, stake_type, stake_description)',
        )
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (challengeId) {
        queryBuilder = queryBuilder.eq('challenge_id', challengeId);
      }

      let rows: PenaltyRow[] = [];
      const primaryRes = await queryBuilder;

      if (primaryRes.error) {
        if (!isMissingColumnError(primaryRes.error, 'resolution_type')) {
          throw primaryRes.error;
        }

        let legacyBuilder = supabase
          .from('penalties')
          .select(
            'id, challenge_id, user_id, member_id, week_number, week_start, sessions_required, sessions_completed, sessions_missed, penalty_type, penalty_description, status, created_at, fulfilled_at, review_notes, challenges(name, stake_type, stake_description)',
          )
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(20);

        if (challengeId) {
          legacyBuilder = legacyBuilder.eq('challenge_id', challengeId);
        }

        const legacyRes = await legacyBuilder;
        if (legacyRes.error) throw legacyRes.error;

        rows = ((legacyRes.data ?? []) as LegacyPenaltyRow[]).map((row) => ({
          ...row,
          resolution_type: null,
          resolution_payload: {},
          resolution_submitted_at: null,
        }));
      } else {
        rows = (primaryRes.data ?? []) as PenaltyRow[];
      }

      const activeRow = rows.find((row) =>
        isActivePenaltyStatus(normalizePenaltyStatus(row.status)),
      );
      if (!activeRow) return null;

      const penaltyType = normalizePenaltyType(activeRow.penalty_type);
      const status = normalizePenaltyStatus(activeRow.status);
      const resolutionPayload = readPenaltyResolutionPayload(activeRow.resolution_payload as never);
      const challenge = activeRow.challenges;
      const description =
        activeRow.penalty_description?.trim() ||
        getPenaltyPrompt(penaltyType, challenge?.stake_description);

      return {
        id: activeRow.id,
        challengeId: activeRow.challenge_id,
        challengeName: challenge?.name?.trim() || 'Current pack',
        weekNumber: activeRow.week_number,
        weekStart: activeRow.week_start,
        penaltyType,
        penaltyLabel: getPenaltyTypeLabel(penaltyType),
        status,
        statusLabel: getPenaltyStatusLabel(status),
        description,
        prompt: getPenaltyPrompt(penaltyType, challenge?.stake_description),
        shortfallLabel: formatPenaltyShortfall(
          activeRow.sessions_completed,
          activeRow.sessions_required,
        ),
        sessionsRequired: activeRow.sessions_required,
        sessionsCompleted: activeRow.sessions_completed,
        sessionsMissed: activeRow.sessions_missed,
        reviewNotes: activeRow.review_notes,
        resolutionType: activeRow.resolution_type,
        resolutionPayload,
        resolutionSubmittedAt: activeRow.resolution_submitted_at,
        resolutionSummary: getPenaltySubmissionSummary({
          resolutionType: activeRow.resolution_type,
          payload: resolutionPayload,
        }),
        createdAt: activeRow.created_at,
        fulfilledAt: activeRow.fulfilled_at,
      };
    },
  });

  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`activePenalty:${user.id}:${challengeId ?? 'all'}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'penalties',
        },
        (payload) => {
          const record = payload.eventType === 'DELETE' ? payload.old : payload.new;
          if (!record || typeof record !== 'object') return;

          const targetUserId =
            'user_id' in record && typeof record.user_id === 'string' ? record.user_id : null;
          const targetChallengeId =
            'challenge_id' in record && typeof record.challenge_id === 'string'
              ? record.challenge_id
              : null;

          if (targetUserId !== user.id) return;
          if (challengeId && targetChallengeId !== challengeId) return;

          queryClient.invalidateQueries({
            queryKey: queryKeys.activePenalty(user.id, challengeId),
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [challengeId, queryClient, user?.id]);

  return {
    ...query,
    isGuestLocked: isGuest || !user?.id,
  };
}
