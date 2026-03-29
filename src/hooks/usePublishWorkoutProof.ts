import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import type { Database } from '@/types/database';
import type { WorkoutLogEntry } from '@/store/proofStore';
import { useProofStore } from '@/store/proofStore';
import { useAuthStore } from '@/store/authStore';

type ChallengeMemberRow = Database['public']['Tables']['challenge_members']['Row'];
type ProofInsert = Database['public']['Tables']['proof_submissions']['Insert'];
type PackMessageInsert = Database['public']['Tables']['pack_messages']['Insert'];

interface PublishWorkoutProofResult {
  submissionId: string;
  shareMessageId: string | null;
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

export function usePublishWorkoutProof() {
  const queryClient = useQueryClient();
  const { user, isGuest } = useAuthStore();
  const markWorkoutLogShared = useProofStore((state) => state.markWorkoutLogShared);
  const isInsideGeofence = useProofStore((state) => state.isInsideGeofence);

  const mutation = useMutation<
    PublishWorkoutProofResult,
    Error,
    { log: WorkoutLogEntry; userId: string }
  >({
    mutationFn: async ({ log, userId }) => {
      const resolvedCaption = resolveProofCaption(log);
      const sessionToken = buildSessionToken(log);

      const { data: memberData, error: memberError } = await supabase
        .from('challenge_members')
        .select('id')
        .eq('challenge_id', log.challengeId)
        .eq('user_id', userId)
        .single();

      if (memberError) {
        throw new Error('You need to join this pack before sharing proof.');
      }

      const member = memberData as Pick<ChallengeMemberRow, 'id'>;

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
          media_duration_sec: log.durationMinutes * 60,
          media_type: 'image/jpeg',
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
          media_type: 'image/jpeg',
          metadata: {
            proof_id: submissionId,
            caption: resolvedCaption,
            local_log_id: log.id,
            media_type: 'image/jpeg',
            media_duration_sec: log.durationMinutes * 60,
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

      return {
        submissionId,
        shareMessageId,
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
