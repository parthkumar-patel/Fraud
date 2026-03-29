import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export interface ProofFeedItem {
  id: string;
  user_id: string;
  status: 'approved' | 'rejected' | 'pending';
  session_date: string;
  media_duration_sec: number | null;
  media_url: string | null;
  media_thumbnail_url: string | null;
  created_at: string | null;
  caption?: string | null;
  /** Device-local workout proofs only (multi-photo carousel). */
  localPhotos?: { uri: string; takenAt: string }[] | null;
  localLogId?: string | null;
  isLocal?: boolean;
  users?: {
    username: string | null;
    display_name: string | null;
    avatar_url: string | null;
  } | null;
}

export function useProofFeed(challengeId: string | null) {
  const queryClient = useQueryClient();
  const today = new Date().toISOString().split('T')[0] ?? '';

  const query = useQuery<ProofFeedItem[]>({
    queryKey: ['proofFeed', challengeId],
    enabled: !!challengeId,
    staleTime: 0, // Always fresh on mount
    queryFn: async () => {
      if (!challengeId) return [];

      const { data, error } = await supabase
        .from('proof_submissions')
        .select('*')
        .eq('challenge_id', challengeId)
        .eq('session_date', today)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data ?? []) as ProofFeedItem[];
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
        () => queryClient.invalidateQueries({ queryKey: ['proofFeed', challengeId] }),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [challengeId, queryClient]);

  return query;
}
