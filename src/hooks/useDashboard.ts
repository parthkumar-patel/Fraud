import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

interface DashboardData {
  members: ChallengeMember[];
  proofs: ProofSubmission[];
  activeSessions: GeofenceSession[];
}

export interface ChallengeMember {
  id: string;
  user_id: string;
  status: string;
  sessions_completed: number;
  current_streak: number;
  fraud_count: number;
  users: {
    id: string;
    username: string | null;
    display_name: string | null;
    avatar_url: string | null;
  } | null;
}

export interface ProofSubmission {
  id: string;
  user_id: string;
  status: 'approved' | 'rejected' | 'pending';
  session_date: string;
  session_duration_minutes: number;
  media_path: string | null;
  submitted_at: string;
  users?: {
    username: string | null;
    display_name: string | null;
    avatar_url: string | null;
  } | null;
}

export interface GeofenceSession {
  id: string;
  user_id: string;
  status: string;
  entered_at: string;
  gps_lat_entry: number | null;
  gps_lng_entry: number | null;
}

export function useDashboard(challengeId: string | null) {
  const queryClient = useQueryClient();
  const today = new Date().toISOString().split('T')[0];

  const query = useQuery<DashboardData>({
    queryKey: ['dashboard', challengeId],
    enabled: !!challengeId,
    staleTime: 30_000,
    queryFn: async () => {
      if (!challengeId) throw new Error('No challenge ID');

      const [membersRes, proofsRes, sessionsRes] = await Promise.all([
        supabase
          .from('challenge_members')
          .select('*, users(id, username, display_name, avatar_url)')
          .eq('challenge_id', challengeId)
          .eq('status', 'active'),
        supabase
          .from('proof_submissions')
          .select('*, users(username, display_name, avatar_url)')
          .eq('challenge_id', challengeId)
          .eq('session_date', today)
          .order('submitted_at', { ascending: false }),
        supabase
          .from('geofence_sessions')
          .select('id, user_id, status, entered_at, gps_lat_entry, gps_lng_entry')
          .eq('challenge_id', challengeId)
          .eq('status', 'active'),
      ]);

      return {
        members: (membersRes.data ?? []) as ChallengeMember[],
        proofs: (proofsRes.data ?? []) as ProofSubmission[],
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
        () => queryClient.invalidateQueries({ queryKey: ['dashboard', challengeId] }),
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
        () => queryClient.invalidateQueries({ queryKey: ['dashboard', challengeId] }),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(sessionChannel);
      supabase.removeChannel(proofChannel);
    };
  }, [challengeId, queryClient]);

  return query;
}
