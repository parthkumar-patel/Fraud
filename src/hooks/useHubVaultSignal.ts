import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';

interface HubVaultSignalAsset {
  id: string;
  createdAt: string | null;
  isPinned: boolean;
}

function isMissingColumnError(error: unknown, columnName: string) {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: string; message?: string };
  return candidate.code === '42703' && candidate.message?.includes(columnName) === true;
}

export function useHubVaultSignal(challengeId: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery<HubVaultSignalAsset[]>({
    queryKey: queryKeys.hubVaultSignal(challengeId),
    enabled: !!challengeId,
    staleTime: 0,
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      if (!challengeId) return [];

      const primaryRes = await supabase
        .from('pack_vault')
        .select('id, created_at, is_pinned')
        .eq('challenge_id', challengeId)
        .order('created_at', { ascending: false });

      if (primaryRes.error) {
        if (!isMissingColumnError(primaryRes.error, 'is_pinned')) {
          throw primaryRes.error;
        }

        const legacyRes = await supabase
          .from('pack_vault')
          .select('id, created_at')
          .eq('challenge_id', challengeId)
          .order('created_at', { ascending: false });

        if (legacyRes.error) {
          throw legacyRes.error;
        }

        return (legacyRes.data ?? []).map((asset) => ({
          id: asset.id,
          createdAt: asset.created_at,
          isPinned: false,
        }));
      }

      return (primaryRes.data ?? []).map((asset) => ({
        id: asset.id,
        createdAt: asset.created_at,
        isPinned: asset.is_pinned,
      }));
    },
  });

  useEffect(() => {
    if (!challengeId) return;

    const channel = supabase
      .channel(`hubVaultSignal:${challengeId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'pack_vault',
          filter: `challenge_id=eq.${challengeId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: queryKeys.hubVaultSignal(challengeId) });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [challengeId, queryClient]);

  return {
    ...query,
    assets: query.data ?? [],
    assetCount: query.data?.length ?? 0,
    latestAssetAt: query.data?.[0]?.createdAt ?? null,
  };
}
