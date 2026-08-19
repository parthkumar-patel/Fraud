import type { Database } from '@/types/database';

type UserRow = Database['public']['Tables']['users']['Row'];
type ChallengeRow = Database['public']['Tables']['challenges']['Row'];
type ChallengeMemberRow = Database['public']['Tables']['challenge_members']['Row'];
type ProofSubmissionRow = Database['public']['Tables']['proof_submissions']['Row'];
type PackMessageRow = Database['public']['Tables']['pack_messages']['Row'];
type PackVaultRow = Database['public']['Tables']['pack_vault']['Row'];
type MessageReactionRow = Database['public']['Tables']['message_reactions']['Row'];

export type UserBrief = Pick<UserRow, 'id' | 'username' | 'display_name' | 'avatar_url'>;

export type ProofBackendStatus = NonNullable<ProofSubmissionRow['status']>;
export type ProofDisplayStatus = 'VERIFIED' | 'INCOMPLETE' | 'FRAUD';
export type ProofCardStatus = 'approved' | 'pending' | 'rejected';

export const USER_BRIEF_SELECT = 'id, username, display_name, avatar_url';

export const PACK_SUMMARY_SELECT = [
  'id',
  'name',
  'description',
  'created_by',
  'invite_code',
  'invite_link',
  'geofence_polygon',
  'geofence_name',
  'geofence_buffer_m',
  'geofence_radius_m',
  'sessions_per_week',
  'min_session_minutes',
  'duration_type',
  'strict_mode',
  'manual_override_votes',
  'stake_type',
  'stake_description',
  'proof_type',
  'proof_duration_sec',
  'reckoning_enabled',
  'reckoning_day',
  'reckoning_hour',
  'category',
  'status',
  'starts_at',
  'ends_at',
  'created_at',
  'updated_at',
].join(', ');

export const CHALLENGE_MEMBER_WITH_USER_SELECT = [
  'id',
  'challenge_id',
  'user_id',
  'role',
  'sessions_completed',
  'current_streak',
  'longest_streak',
  'total_penalties',
  'total_penalties_paid',
  'fraud_status',
  'joined_at',
  `users(${USER_BRIEF_SELECT})`,
].join(', ');

export const CHALLENGE_MEMBER_WITH_PACK_SELECT = [
  'id',
  'challenge_id',
  'user_id',
  'role',
  'sessions_completed',
  'current_streak',
  'longest_streak',
  'total_penalties',
  'total_penalties_paid',
  'fraud_status',
  'joined_at',
  `challenges(${PACK_SUMMARY_SELECT})`,
].join(', ');

export const PROOF_FEED_WITH_USER_SELECT = [
  'id',
  'challenge_id',
  'user_id',
  'member_id',
  'session_date',
  'media_url',
  'media_thumbnail_url',
  'media_type',
  'media_duration_sec',
  'status',
  'caption',
  'created_at',
  `users(${USER_BRIEF_SELECT})`,
].join(', ');

export const HUB_MESSAGE_WITH_USER_SELECT = [
  'id',
  'challenge_id',
  'user_id',
  'content',
  'media_url',
  'media_type',
  'reply_to_id',
  'is_system_message',
  'system_event_type',
  'message_type',
  'metadata',
  'created_at',
  `users(${USER_BRIEF_SELECT})`,
].join(', ');

export const MESSAGE_REACTION_SELECT = ['id', 'message_id', 'user_id', 'emoji', 'created_at'].join(
  ', ',
);

export const PACK_VAULT_WITH_USER_SELECT = [
  'id',
  'challenge_id',
  'user_id',
  'proof_id',
  'asset_type',
  'title',
  'media_url',
  'media_thumbnail_url',
  'media_type',
  'caption',
  'is_pinned',
  'metadata',
  'created_at',
  `users(${USER_BRIEF_SELECT})`,
].join(', ');

export type PackSummary = Pick<
  ChallengeRow,
  | 'id'
  | 'name'
  | 'description'
  | 'created_by'
  | 'invite_code'
  | 'invite_link'
  | 'geofence_polygon'
  | 'geofence_name'
  | 'geofence_buffer_m'
  | 'geofence_radius_m'
  | 'sessions_per_week'
  | 'min_session_minutes'
  | 'duration_type'
  | 'strict_mode'
  | 'manual_override_votes'
  | 'stake_type'
  | 'stake_description'
  | 'proof_type'
  | 'proof_duration_sec'
  | 'reckoning_enabled'
  | 'reckoning_day'
  | 'reckoning_hour'
  | 'category'
  | 'status'
  | 'starts_at'
  | 'ends_at'
  | 'created_at'
  | 'updated_at'
>;

export type ChallengeMemberWithUser = Pick<
  ChallengeMemberRow,
  | 'id'
  | 'challenge_id'
  | 'user_id'
  | 'role'
  | 'sessions_completed'
  | 'current_streak'
  | 'longest_streak'
  | 'total_penalties'
  | 'total_penalties_paid'
  | 'fraud_status'
  | 'joined_at'
> & {
  users: UserBrief | null;
};

export type ChallengeMembershipWithPack = Pick<
  ChallengeMemberRow,
  | 'id'
  | 'challenge_id'
  | 'user_id'
  | 'role'
  | 'sessions_completed'
  | 'current_streak'
  | 'longest_streak'
  | 'total_penalties'
  | 'total_penalties_paid'
  | 'fraud_status'
  | 'joined_at'
> & {
  challenges: PackSummary | null;
};

export type FeedProofWithUser = Pick<
  ProofSubmissionRow,
  | 'id'
  | 'challenge_id'
  | 'user_id'
  | 'member_id'
  | 'session_date'
  | 'media_url'
  | 'media_thumbnail_url'
  | 'media_type'
  | 'media_duration_sec'
  | 'status'
  | 'caption'
  | 'created_at'
> & {
  users: UserBrief | null;
};

export type HubMessageWithUser = Pick<
  PackMessageRow,
  | 'id'
  | 'challenge_id'
  | 'user_id'
  | 'content'
  | 'media_url'
  | 'media_type'
  | 'reply_to_id'
  | 'is_system_message'
  | 'system_event_type'
  | 'message_type'
  | 'metadata'
  | 'created_at'
> & {
  users: UserBrief | null;
};

export type HubMessageReaction = Pick<
  MessageReactionRow,
  'id' | 'message_id' | 'user_id' | 'emoji' | 'created_at'
>;

export type PackVaultWithUser = Pick<
  PackVaultRow,
  | 'id'
  | 'challenge_id'
  | 'user_id'
  | 'proof_id'
  | 'asset_type'
  | 'title'
  | 'media_url'
  | 'media_thumbnail_url'
  | 'media_type'
  | 'caption'
  | 'is_pinned'
  | 'metadata'
  | 'created_at'
> & {
  users: UserBrief | null;
};

export function mapProofStatusToDisplay(status: ProofSubmissionRow['status']): ProofDisplayStatus {
  switch (status) {
    case 'approved':
      return 'VERIFIED';
    case 'rejected':
      return 'FRAUD';
    case 'pending':
    case 'manual_review':
    case 'expired':
    default:
      return 'INCOMPLETE';
  }
}

export function mapProofStatusToCard(status: ProofSubmissionRow['status']): ProofCardStatus {
  switch (status) {
    case 'approved':
      return 'approved';
    case 'rejected':
      return 'rejected';
    case 'pending':
    case 'manual_review':
    case 'expired':
    default:
      return 'pending';
  }
}
