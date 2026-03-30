import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { PROOF_FEED_WITH_USER_SELECT, type FeedProofWithUser } from '@/lib/challengeData';
import { queryKeys } from '@/lib/queryKeys';

export interface ProofFeedItem extends FeedProofWithUser {
  /** Device-local workout proofs only (multi-photo carousel). */
  localPhotos?: { uri: string; takenAt: string }[] | null;
  localLogId?: string | null;
  isLocal?: boolean;
}

export function useProofFeed(challengeId: string | null) {
  const queryClient = useQueryClient();
  const today = new Date().toISOString().split('T')[0] ?? '';

  const query = useQuery<ProofFeedItem[]>({
    queryKey: queryKeys.proofFeed(challengeId),
    enabled: !!challengeId,
    staleTime: 0, // Always fresh on mount
    queryFn: async () => {
      if (!challengeId) return [];

      const { data, error } = await supabase
        .from('proof_submissions')
        .select(PROOF_FEED_WITH_USER_SELECT)
        .eq('challenge_id', challengeId)
        .eq('session_date', today)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data ?? []) as unknown as ProofFeedItem[];
    },
  });

  // Realtime: invalidate on new proof INSERT
  useEffect(() => {
    if (!challengeId) return;

    const channel = supabase
      .channel(`proofFeed:${challengeId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'proof_submissions',
          filter: `challenge_id=eq.${challengeId}`,
        },
        () => queryClient.invalidateQueries({ queryKey: queryKeys.proofFeed(challengeId) }),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [challengeId, queryClient]);

  return query;
}
