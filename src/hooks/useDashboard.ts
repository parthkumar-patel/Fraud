import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import {
  CHALLENGE_MEMBER_WITH_USER_SELECT,
  PROOF_FEED_WITH_USER_SELECT,
  type ChallengeMemberWithUser,
  type FeedProofWithUser,
} from '@/lib/challengeData';
import { queryKeys } from '@/lib/queryKeys';

interface DashboardData {
  members: ChallengeMember[];
  proofs: ProofSubmission[];
  activeSessions: GeofenceSession[];
}

export interface GeofenceSession {
  id: string;
  user_id: string;
  status: string;
  entered_at: string;
  entry_lat: number | null;
  entry_lng: number | null;
}

export function useDashboard(challengeId: string | null) {
  const queryClient = useQueryClient();
  const today = new Date().toISOString().split('T')[0] ?? '';

  const query = useQuery<DashboardData>({
    queryKey: queryKeys.dashboard(challengeId),
    enabled: !!challengeId,
    staleTime: 30_000,
    queryFn: async () => {
      if (!challengeId) throw new Error('No challenge ID');

      const [membersRes, proofsRes, sessionsRes] = await Promise.all([
        supabase
          .from('challenge_members')
          .select(CHALLENGE_MEMBER_WITH_USER_SELECT)
          .eq('challenge_id', challengeId),
        supabase
          .from('proof_submissions')
          .select(PROOF_FEED_WITH_USER_SELECT)
          .eq('challenge_id', challengeId)
          .eq('session_date', today)
          .order('created_at', { ascending: false }),
        supabase
          .from('geofence_sessions')
          .select('id, user_id, status, entered_at, entry_lat, entry_lng')
          .eq('challenge_id', challengeId)
          .eq('status', 'active'),
      ]);

      if (membersRes.error) throw membersRes.error;
      if (proofsRes.error) throw proofsRes.error;
      if (sessionsRes.error) throw sessionsRes.error;

      return {
        members: (membersRes.data ?? []) as unknown as ChallengeMemberWithUser[],
        proofs: (proofsRes.data ?? []) as unknown as FeedProofWithUser[],
        activeSessions: (sessionsRes.data ?? []) as GeofenceSession[],
      };
    },
  });

  // Realtime subscriptions
  useEffect(() => {
    if (!challengeId) return;

    const sessionChannel = supabase
      .channel(`dashboard:sessions:${challengeId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'geofence_sessions',
          filter: `challenge_id=eq.${challengeId}`,
        },
        () => queryClient.invalidateQueries({ queryKey: queryKeys.dashboard(challengeId) }),
      )
      .subscribe();

    const proofChannel = supabase
      .channel(`dashboard:proofs:${challengeId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'proof_submissions',
          filter: `challenge_id=eq.${challengeId}`,
        },
        () => queryClient.invalidateQueries({ queryKey: queryKeys.dashboard(challengeId) }),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(sessionChannel);
      supabase.removeChannel(proofChannel);
    };
  }, [challengeId, queryClient]);

  return query;
}

export type ChallengeMember = ChallengeMemberWithUser;
export type ProofSubmission = FeedProofWithUser;
