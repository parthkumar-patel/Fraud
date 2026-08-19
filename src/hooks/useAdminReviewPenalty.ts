import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/store/authStore';
import type { AdminPenaltyAction } from '@/lib/penalties';

interface ReviewPenaltyResponse {
  penalty_id: string;
  status: string;
  deduped: boolean;
}

type ReviewPenaltyInput = {
  penaltyId: string;
  challengeId: string;
  action: AdminPenaltyAction;
  reviewNotes?: string | null;
};

export function useAdminReviewPenalty() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  return useMutation<ReviewPenaltyResponse, Error, ReviewPenaltyInput>({
    mutationFn: async (input) => {
      const { data, error } = await supabase.functions.invoke('resolve-penalty', {
        body: {
          penalty_id: input.penaltyId,
          action: input.action,
          review_notes: input.reviewNotes ?? null,
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      return data as ReviewPenaltyResponse;
    },
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.reckoningQueue(variables.challengeId),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.activePenalty(user?.id, variables.challengeId),
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.activePenalty(user?.id, null) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.hubChat(variables.challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.hubFeed(variables.challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.hubStats(variables.challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard(variables.challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.challengesList(user?.id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.currentPack(user?.id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.meProfile(user?.id) }),
      ]);
    },
  });
}
