import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/store/authStore';
import type { Database } from '@/types/database';

type ChallengeUpdate = Database['public']['Tables']['challenges']['Update'];

export function useUpdateHubRules(challengeId: string | null) {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  return useMutation<void, Error, ChallengeUpdate>({
    mutationFn: async (patch) => {
      if (!challengeId) {
        throw new Error('Pack rules are unavailable right now.');
      }

      const { error } = await supabase
        .from('challenges')
        .update(patch)
        .eq('id', challengeId)
        .select('id')
        .single();

      if (error) {
        throw new Error(error.message);
      }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.challengesList(user?.id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.currentPack(user?.id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.hubStats(challengeId) }),
      ]);
    },
  });
}
