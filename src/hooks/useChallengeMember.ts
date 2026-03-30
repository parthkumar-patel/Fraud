import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { queryKeys } from '@/lib/queryKeys';

export interface ChallengeMemberData {
  id: string;
  user_id: string;
  challenge_id: string;
  sessions_completed: number | null;
  current_streak: number | null;
  longest_streak: number | null;
  fraud_status: 'clean' | 'at_risk' | 'fraud' | null;
  total_penalties: number | null;
  total_penalties_paid: number | null;
}

export function useChallengeMember(challengeId: string | null) {
  const { user } = useAuthStore();

  return useQuery<ChallengeMemberData | null>({
    queryKey: queryKeys.challengeMember(challengeId, user?.id),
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
