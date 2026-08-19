import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/store/authStore';
import type { MemberPenaltyAction } from '@/lib/penalties';

interface ResolvePenaltyResponse {
  penalty_id: string;
  status: string;
  resolution_type?: string | null;
  deduped: boolean;
}

type ResolvePenaltyInput = {
  penaltyId: string;
  challengeId: string;
  action: MemberPenaltyAction;
  socialUrl?: string | null;
  submissionNote?: string | null;
};

export function useResolvePenalty() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  return useMutation<ResolvePenaltyResponse, Error, ResolvePenaltyInput>({
    mutationFn: async (input) => {
      const { data, error } = await supabase.functions.invoke('resolve-penalty', {
        body: {
          penalty_id: input.penaltyId,
          action: input.action,
          social_url: input.socialUrl ?? null,
          submission_note: input.submissionNote ?? null,
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      return data as ResolvePenaltyResponse;
    },
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.activePenalty(user?.id, variables.challengeId),
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.activePenalty(user?.id, null) }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.reckoningQueue(variables.challengeId),
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.hubChat(variables.challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.hubFeed(variables.challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.hubStats(variables.challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard(variables.challengeId) }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.challengeMember(variables.challengeId, user?.id),
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.challengesList(user?.id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.currentPack(user?.id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.meProfile(user?.id) }),
      ]);
    },
  });
}
