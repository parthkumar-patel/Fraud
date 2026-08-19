import type { ChallengeDurationType, ChallengeStakeType } from '@/store/challengeCreationStore';

export interface ChallengeStakePreset {
  type: ChallengeStakeType;
  label: string;
  subtitle: string;
  badge?: string;
}

export const CHALLENGE_STAKE_PRESETS: ChallengeStakePreset[] = [
  {
    type: 'ice_cream',
    label: 'Ice Cream',
    subtitle: 'Losers buy the winner a premium scoop.',
    badge: 'Most Popular',
  },
  {
    type: 'squats_reel',
    label: '50 Squats Reel',
    subtitle: 'Post a 50-squat clip on Instagram as the pack tax.',
  },
  {
    type: 'custom_vote',
    label: 'Write Your Own Rule',
    subtitle: 'Define a custom consequence that fits your pack.',
  },
];

const INVITE_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DEFAULT_JOIN_HOST = 'https://fraud.app/join';
const DEFAULT_APP_JOIN_SCHEME = 'fraud://join';

export function createChallengeInviteCode(length = 8) {
  let code = '';
  for (let index = 0; index < length; index += 1) {
    const randomIndex = Math.floor(Math.random() * INVITE_CODE_ALPHABET.length);
    code += INVITE_CODE_ALPHABET[randomIndex];
  }
  return code;
}

export function buildChallengeInviteLink(inviteCode: string) {
  return `${DEFAULT_JOIN_HOST}/${inviteCode}`;
}

export function buildChallengeInviteDeepLink(inviteCode: string) {
  return `${DEFAULT_APP_JOIN_SCHEME}/${inviteCode}`;
}

export function getChallengeEndDate(durationType: ChallengeDurationType, from = new Date()) {
  const next = new Date(from);
  switch (durationType) {
    case 'monthly':
    case 'sprint_30':
      next.setDate(next.getDate() + 30);
      return next.toISOString();
    case 'sprint_7':
    case 'weekly':
    default:
      next.setDate(next.getDate() + 7);
      return next.toISOString();
  }
}

export function getStakeDescription(
  stakeType: ChallengeStakeType,
  customDescription: string | null | undefined,
) {
  if (stakeType === 'custom_vote') {
    return customDescription?.trim() || 'Pack-defined consequence';
  }
  return CHALLENGE_STAKE_PRESETS.find((preset) => preset.type === stakeType)?.subtitle ?? null;
}
