import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';

export interface ChallengeMemberData {
  id: string;
  user_id: string;
  challenge_id: string;
  status: string;
  sessions_completed: number;
  total_sessions_required: number;
  current_streak: number;
  longest_streak: number;
  fraud_count: number;
  fraud_status: 'clean' | 'warned' | 'fraud';
  xp_total: number;
  score: number;
}

export function useChallengeMember(challengeId: string | null) {
  const { user } = useAuthStore();

  return useQuery<ChallengeMemberData | null>({
    queryKey: ['challengeMember', challengeId, user?.id],
    enabled: !!challengeId && !!user?.id,
    staleTime: 60_000,
    queryFn: async () => {
      if (!challengeId || !user?.id) return null;

      const { data, error } = await supabase
        .from('challenge_members')
        .select('*')
        .eq('challenge_id', challengeId)
        .eq('user_id', user.id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') return null; // Not a member
        throw error;
      }

      return data as ChallengeMemberData;
    },
  });
}
