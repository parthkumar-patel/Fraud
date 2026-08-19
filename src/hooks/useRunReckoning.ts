import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/store/authStore';

type ReckoningMode = 'preview' | 'warn' | 'run';

interface ReckoningResponseSummary {
  challengeId: string;
  challengeName: string;
  weekStart: string;
  weekNumber: number;
  reckoningAt: string;
  warningAt: string;
  candidateCount: number;
  warnedCount: number;
  processedCount: number;
  penaltyCount: number;
}

interface ReckoningResponse {
  mode: ReckoningMode;
  challenge_count: number;
  summaries: ReckoningResponseSummary[];
}

export function useRunReckoning(challengeId: string | null) {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  return useMutation<ReckoningResponse, Error, { mode: ReckoningMode }>({
    mutationFn: async ({ mode }) => {
      if (!challengeId) {
        throw new Error('Reckoning actions require a challenge ID.');
      }

      const { data, error } = await supabase.functions.invoke('sunday-reckoning', {
        body: {
          mode,
          challenge_id: challengeId,
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      return data as ReckoningResponse;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.reckoningQueue(challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.hubStats(challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.hubChat(challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.hubFeed(challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.activePenalty(user?.id, challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.activePenalty(user?.id, null) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.challengesList(user?.id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.currentPack(user?.id) }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.challengeMember(challengeId, user?.id),
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard(challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.meProfile(user?.id) }),
      ]);
    },
  });
}
