import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useChallengeHubStore } from '@/store/challengeHubStore';

export interface ChallengeInvitePreview {
  challenge_id: string;
  name: string;
  description: string | null;
  geofence_name: string | null;
  sessions_per_week: number;
  min_session_minutes: number;
  duration_type: string;
  strict_mode: boolean | null;
  member_count: number;
  invite_code: string;
}

export interface JoinChallengeInviteResult {
  challenge_id: string;
  joined: boolean;
  already_member: boolean;
  invite_code: string;
}

const INVITE_ERROR_MESSAGES: Record<string, string> = {
  AUTH_REQUIRED: 'Sign in to join this pack.',
  INVALID_INVITE: 'That invite code does not match an active pack.',
  PACK_FULL: 'This pack is already full.',
};

function normalizeInviteCode(value: string) {
  return value.trim().toUpperCase();
}

export function useChallengeInvitePreview(inviteCode: string, enabled = true) {
  const normalizedCode = normalizeInviteCode(inviteCode);

  return useQuery<ChallengeInvitePreview | null>({
    queryKey: ['challengeInvitePreview', normalizedCode],
    enabled: enabled && normalizedCode.length >= 6,
    staleTime: 30_000,
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('preview_challenge_invite', {
        invite_code_input: normalizedCode,
      });

      if (error) throw new Error(error.message);
      return (data?.[0] as ChallengeInvitePreview | undefined) ?? null;
    },
  });
}

export function useJoinChallengeInvite(userId: string | null | undefined) {
  const queryClient = useQueryClient();
  const setCurrentPack = useChallengeHubStore((state) => state.setCurrentPack);

  return useMutation<JoinChallengeInviteResult, Error, string>({
    mutationFn: async (inviteCode) => {
      const normalizedCode = normalizeInviteCode(inviteCode);
      const { data, error } = await supabase.rpc('join_challenge_invite', {
        invite_code_input: normalizedCode,
      });

      if (error) {
        throw new Error(INVITE_ERROR_MESSAGES[error.message] ?? error.message);
      }

      const result = (data?.[0] as JoinChallengeInviteResult | undefined) ?? null;
      if (!result) {
        throw new Error('That invite code does not match an active pack.');
      }
      return result;
    },
    onSuccess: (result) => {
      if (userId) {
        setCurrentPack(userId, result.challenge_id);
        queryClient.invalidateQueries({ queryKey: queryKeys.challengesList(userId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.currentPack(userId) });
      }
    },
  });
}
