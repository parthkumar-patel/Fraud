import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import {
  buildChallengeInviteLink,
  createChallengeInviteCode,
  getChallengeEndDate,
} from '@/lib/challengeCreation';
import { queryKeys } from '@/lib/queryKeys';
import type { Database } from '@/types/database';
import type { ChallengeCreationDraft } from '@/store/challengeCreationStore';
import { useChallengeHubStore } from '@/store/challengeHubStore';

interface CreateChallengeParams {
  draft: ChallengeCreationDraft;
  userId: string;
}

interface CreateChallengeResult {
  challengeId: string;
  inviteCode: string;
  inviteLink: string;
}

const UNIQUE_VIOLATION_CODE = '23505';

type ChallengeInsert = Database['public']['Tables']['challenges']['Insert'];

const RECURSIVE_POLICY_MESSAGE =
  'infinite recursion detected in policy for relation "challenge_members"';

function normalizeCreateChallengeErrorMessage(message: string) {
  if (message.includes(RECURSIVE_POLICY_MESSAGE)) {
    return 'Pack launch is blocked by outdated database policies. Apply the latest Supabase migration and try again.';
  }

  return message;
}

function buildChallengeInsert(
  draft: ChallengeCreationDraft,
  userId: string,
  inviteCode: string,
): ChallengeInsert {
  const inviteLink = buildChallengeInviteLink(inviteCode);
  const startsAt = new Date().toISOString();

  return {
    name: draft.name.trim(),
    description: draft.description.trim() || null,
    created_by: userId,
    invite_code: inviteCode,
    invite_link: inviteLink,
    geofence_polygon: (draft.geofencePolygon ?? null) as ChallengeInsert['geofence_polygon'],
    geofence_name: draft.geofenceName,
    geofence_radius_m: draft.geofenceRadiusM,
    geofence_buffer_m: draft.geofenceBufferM,
    sessions_per_week: draft.sessionsPerWeek,
    min_session_minutes: draft.minSessionMinutes,
    duration_type: draft.durationType,
    starts_at: startsAt,
    ends_at: getChallengeEndDate(draft.durationType, new Date(startsAt)),
    stake_type: draft.stakeType,
    stake_description: draft.stakeDescription?.trim() || null,
    strict_mode: draft.strictMode,
    proof_type: 'live_photo' as const,
    category: draft.geofenceName ? `${draft.geofenceName} Pack` : null,
  };
}

export function useCreateChallenge() {
  const queryClient = useQueryClient();
  const setCurrentPack = useChallengeHubStore((state) => state.setCurrentPack);

  return useMutation<CreateChallengeResult, Error, CreateChallengeParams>({
    mutationFn: async ({ draft, userId }) => {
      let attempt = 0;
      let lastError: Error | null = null;

      while (attempt < 2) {
        attempt += 1;
        const inviteCode = draft.inviteCode?.trim() || createChallengeInviteCode();
        const challengeInsert = buildChallengeInsert(draft, userId, inviteCode);

        const { data: challenge, error: challengeError } = await supabase
          .from('challenges')
          .insert(challengeInsert)
          .select('id, invite_code, invite_link')
          .single();

        if (challengeError) {
          if ((challengeError as { code?: string }).code === UNIQUE_VIOLATION_CODE) {
            lastError = new Error('Invite code collision. Regenerating and trying again.');
            continue;
          }
          throw new Error(normalizeCreateChallengeErrorMessage(challengeError.message));
        }

        const { error: membershipError } = await supabase.from('challenge_members').insert({
          challenge_id: challenge.id,
          user_id: userId,
          role: 'admin',
        });

        if (membershipError) {
          throw new Error(normalizeCreateChallengeErrorMessage(membershipError.message));
        }

        setCurrentPack(userId, challenge.id);
        return {
          challengeId: challenge.id,
          inviteCode: challenge.invite_code,
          inviteLink: challenge.invite_link ?? buildChallengeInviteLink(challenge.invite_code),
        };
      }

      throw lastError ?? new Error('Challenge launch failed. Try again.');
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.challengesList(variables.userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.currentPack(variables.userId) });
    },
  });
}
