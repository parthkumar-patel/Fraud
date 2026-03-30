import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/store/authStore';

interface FlagFraudVoteParams {
  challengeId: string;
  proofId: string;
  reason?: string | null;
}

export function useFlagFraudVote() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  return useMutation<{ alreadyFlagged: boolean }, Error, FlagFraudVoteParams>({
    mutationFn: async ({ challengeId, proofId, reason }) => {
      if (!user?.id) {
        throw new Error('You need to sign in before you can flag proof.');
      }

      const { data: existingVote, error: existingVoteError } = await supabase
        .from('override_votes')
        .select('id')
        .eq('challenge_id', challengeId)
        .eq('proof_id', proofId)
        .eq('voter_id', user.id)
        .eq('vote', 'reject')
        .maybeSingle();

      if (existingVoteError) {
        throw new Error(existingVoteError.message);
      }

      if (existingVote) {
        return { alreadyFlagged: true };
      }

      const { error: insertError } = await supabase.from('override_votes').insert({
        challenge_id: challengeId,
        proof_id: proofId,
        voter_id: user.id,
        vote: 'reject',
        reason: reason?.trim() || 'Flagged from the hub feed.',
      });

      if (insertError) {
        throw new Error(insertError.message);
      }

      return { alreadyFlagged: false };
    },
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hubFeed(variables.challengeId) });
    },
  });
}
