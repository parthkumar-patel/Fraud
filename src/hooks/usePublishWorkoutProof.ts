import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import type { Database } from '@/types/database';
import type { WorkoutLogEntry } from '@/store/proofStore';
import { useProofStore } from '@/store/proofStore';
import { useAuthStore } from '@/store/authStore';
import { buildProofMediaDescriptor } from '@/lib/media';

type ChallengeMemberRow = Database['public']['Tables']['challenge_members']['Row'];
type ProofInsert = Database['public']['Tables']['proof_submissions']['Insert'];
type PackMessageInsert = Database['public']['Tables']['pack_messages']['Insert'];

interface PublishWorkoutProofResult {
  submissionId: string;
  shareMessageId: string | null;
  progressionSyncStatus: 'synced' | 'deduped' | 'failed';
  progressionSyncMessage: string | null;
}

function resolveProofCaption(log: WorkoutLogEntry) {
  const trimmed = log.caption?.trim();
  if (trimmed) return trimmed;

  if (log.durationMinutes > 0) {
    return `${log.durationMinutes} MIN SESSION. NO EXCUSES.`;
  }

  return 'LOCKED IN. DAILY PROOF SUBMITTED.';
}

function buildSessionToken(log: WorkoutLogEntry) {
  return `local-proof:${log.challengeId}:${log.id}`;
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function usePublishWorkoutProof() {
  const queryClient = useQueryClient();
  const { user, isGuest } = useAuthStore();
  const markWorkoutLogShared = useProofStore((state) => state.markWorkoutLogShared);
  const isInsideGeofence = useProofStore((state) => state.isInsideGeofence);

  async function syncProgressionReward(challengeId: string, submissionId: string) {
    let lastMessage: string | null = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const { data, error } = await supabase.functions.invoke('award-xp', {
          body: {
            event_type: 'session_verified',
            challenge_id: challengeId,
            source_type: 'proof_submission',
            source_id: submissionId,
          },
        });

        if (!error) {
          return {
            status: data?.deduped ? ('deduped' as const) : ('synced' as const),
            message: null,
          };
        }

        lastMessage = error.message;
      } catch (error) {
        lastMessage =
          error instanceof Error ? error.message : 'Progression sync is temporarily unavailable.';
      }

      if (attempt === 0) {
        await wait(700);
      }
    }

    return {
      status: 'failed' as const,
      message: lastMessage ?? 'Progression sync is temporarily unavailable.',
    };
  }

  const mutation = useMutation<
    PublishWorkoutProofResult,
    Error,
    { log: WorkoutLogEntry; userId: string }
  >({
    mutationFn: async ({ log, userId }) => {
      const resolvedCaption = resolveProofCaption(log);
      const sessionToken = buildSessionToken(log);
      const media = buildProofMediaDescriptor({
        mediaType: 'photo',
        durationSec: log.durationMinutes * 60,
      });

      const { data: memberData, error: memberError } = await supabase
        .from('challenge_members')
        .select('id, sessions_completed')
        .eq('challenge_id', log.challengeId)
        .eq('user_id', userId)
        .single();

      if (memberError) {
        throw new Error('You need to join this pack before sharing proof.');
      }

      const member = memberData as Pick<ChallengeMemberRow, 'id' | 'sessions_completed'>;

      const { data: existingProofData, error: existingProofError } = await supabase
        .from('proof_submissions')
        .select('id')
        .eq('challenge_id', log.challengeId)
        .eq('user_id', userId)
        .eq('session_token', sessionToken)
        .maybeSingle();

      if (existingProofError) {
        throw new Error(existingProofError.message);
      }

      let submissionId = existingProofData?.id ?? null;

      if (!submissionId) {
        const proofInsert: ProofInsert = {
          challenge_id: log.challengeId,
          user_id: userId,
          member_id: member.id,
          session_token: sessionToken,
          session_date: log.endedAt.slice(0, 10),
          client_timestamp: log.endedAt,
          media_duration_sec: media.durationSec,
          media_type: media.proofKind === 'unknown' ? 'photo' : media.proofKind,
          caption: resolvedCaption,
          status: 'approved',
          is_inside_geofence: isInsideGeofence,
        };

        const { data: insertedProof, error: proofError } = await supabase
          .from('proof_submissions')
          .insert(proofInsert)
          .select('id')
          .single();

        if (proofError) {
          throw new Error(proofError.message);
        }

        submissionId = insertedProof.id;

        const { error: sessionCountError } = await supabase
          .from('challenge_members')
          .update({
            sessions_completed: (member.sessions_completed ?? 0) + 1,
          })
          .eq('id', member.id);

        if (sessionCountError) {
          throw new Error(sessionCountError.message);
        }
      }

      const { data: existingMessageData, error: existingMessageError } = await supabase
        .from('pack_messages')
        .select('id')
        .eq('challenge_id', log.challengeId)
        .eq('user_id', userId)
        .eq('message_type', 'proof_share')
        .contains('metadata', { local_log_id: log.id })
        .maybeSingle();

      if (existingMessageError) {
        throw new Error(existingMessageError.message);
      }

      let shareMessageId = existingMessageData?.id ?? null;

      if (!shareMessageId) {
        const messageInsert: PackMessageInsert = {
          challenge_id: log.challengeId,
          user_id: userId,
          content: resolvedCaption,
          message_type: 'proof_share',
          media_type: media.renderKind === 'unknown' ? 'image' : media.renderKind,
          metadata: {
            proof_id: submissionId,
            caption: resolvedCaption,
            local_log_id: log.id,
            media_kind: media.proofKind,
            media_type: media.proofKind === 'unknown' ? 'photo' : media.proofKind,
            render_media_kind: media.renderKind === 'unknown' ? 'image' : media.renderKind,
            media_duration_sec: media.durationSec,
            media_url: media.mediaUrl,
            thumbnail_url: media.thumbnailUrl,
            session_date: log.endedAt.slice(0, 10),
          },
        };

        const { data: insertedMessage, error: messageError } = await supabase
          .from('pack_messages')
          .insert(messageInsert)
          .select('id')
          .single();

        if (messageError) {
          throw new Error(messageError.message);
        }

        shareMessageId = insertedMessage.id;
      }

      const progressionSync = await syncProgressionReward(log.challengeId, submissionId);

      return {
        submissionId,
        shareMessageId,
        progressionSyncStatus: progressionSync.status,
        progressionSyncMessage: progressionSync.message,
      };
    },
    onSuccess: ({ submissionId, shareMessageId }, variables) => {
      markWorkoutLogShared(variables.log.id, {
        submissionId,
        shareMessageId,
      });

      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard(variables.log.challengeId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.proofFeed(variables.log.challengeId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.hubFeed(variables.log.challengeId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.hubChat(variables.log.challengeId) });
      queryClient.invalidateQueries({
        queryKey: queryKeys.challengeMember(variables.log.challengeId, variables.userId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.challengesList(variables.userId) });
      queryClient.invalidateQueries({ queryKey: ['ranks'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.meProfile(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.combatLog(variables.userId) });
    },
  });

  function publishWorkoutProof(
    log: WorkoutLogEntry | null,
    callbacks?: {
      onError?: (error: Error) => void;
      onSuccess?: (result: PublishWorkoutProofResult) => void;
    },
  ) {
    if (!log || !user?.id || isGuest) return;

    mutation.mutate(
      { log, userId: user.id },
      {
        onError: (error) => {
          callbacks?.onError?.(error);
        },
        onSuccess: (result) => {
          callbacks?.onSuccess?.(result);
        },
      },
    );
  }

  return {
    ...mutation,
    publishWorkoutProof,
  };
}
