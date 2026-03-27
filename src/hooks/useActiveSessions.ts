import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export interface ActiveSession {
  id: string;
  user_id: string;
  entered_at: string;
  gps_lat_entry: number | null;
  gps_lng_entry: number | null;
}

export function useActiveSessions(challengeId: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery<ActiveSession[]>({
    queryKey: ['activeSessions', challengeId],
    enabled: !!challengeId,
    staleTime: 15_000,
    queryFn: async () => {
      if (!challengeId) return [];

      const { data, error } = await supabase
        .from('geofence_sessions')
        .select('id, user_id, entered_at, gps_lat_entry, gps_lng_entry')
        .eq('challenge_id', challengeId)
        .eq('status', 'active');

      if (error) throw error;
      return (data ?? []) as ActiveSession[];
    },
  });

  // Realtime: live updates for heat map dots
  useEffect(() => {
    if (!challengeId) return;

    const channel = supabase
      .channel(`activeSessions:${challengeId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'geofence_sessions',
          filter: `challenge_id=eq.${challengeId}`,
        },
        () => queryClient.invalidateQueries({ queryKey: ['activeSessions', challengeId] }),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [challengeId, queryClient]);

  return query;
}
