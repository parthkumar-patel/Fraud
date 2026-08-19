import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';

export function useToggleVaultPin(challengeId: string | null) {
  const queryClient = useQueryClient();

  return useMutation<void, Error, { assetId: string; isPinned: boolean }>({
    mutationFn: async ({ assetId, isPinned }) => {
      if (!challengeId) {
        throw new Error('Vault pinning is unavailable right now.');
      }

      if (isPinned) {
        const { error: unpinError } = await supabase
          .from('pack_vault')
          .update({ is_pinned: false })
          .eq('challenge_id', challengeId)
          .eq('is_pinned', true)
          .neq('id', assetId);

        if (unpinError) {
          throw new Error(unpinError.message);
        }
      }

      const { error } = await supabase
        .from('pack_vault')
        .update({ is_pinned: isPinned })
        .eq('challenge_id', challengeId)
        .eq('id', assetId)
        .select('id')
        .single();

      if (error) {
        throw new Error(error.message);
      }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.hubVault(challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.hubVaultSignal(challengeId) }),
      ]);
    },
  });
}
