import type { Json } from '@/types/database';

export type PenaltyType = 'ice_cream' | 'squats_reel' | 'custom_vote' | 'buyback';
export type PenaltyStatus =
  | 'issued'
  | 'submitted'
  | 'resolved'
  | 'rejected'
  | 'pending'
  | 'fulfilled'
  | 'buyback_paid'
  | 'disputed'
  | 'waived';
export type MemberPenaltyAction =
  | 'ice_cream_confirmed'
  | 'reel_submitted'
  | 'custom_resolution_submitted';
export type AdminPenaltyAction = 'approve' | 'reject' | 'reopen';
export type PenaltyAction = MemberPenaltyAction | AdminPenaltyAction;

export interface PenaltyResolutionPayload {
  social_url?: string;
  submission_note?: string;
  challenge_stake_type?: string;
  admin_reviewed_by?: string;
}

export function readPenaltyResolutionPayload(
  value: Json | null | undefined,
): PenaltyResolutionPayload {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }

  return value as unknown as PenaltyResolutionPayload;
}

export function normalizePenaltyType(value: string | null | undefined): PenaltyType {
  switch (value) {
    case 'ice_cream':
    case 'squats_reel':
    case 'custom_vote':
    case 'buyback':
      return value;
    default:
      return 'custom_vote';
  }
}

export function normalizePenaltyStatus(value: string | null | undefined): PenaltyStatus {
  switch (value) {
    case 'issued':
    case 'submitted':
    case 'resolved':
    case 'rejected':
    case 'pending':
    case 'fulfilled':
    case 'buyback_paid':
    case 'disputed':
    case 'waived':
      return value;
    default:
      return 'issued';
  }
}

export function isActivePenaltyStatus(status: PenaltyStatus) {
  return (
    status === 'issued' ||
    status === 'submitted' ||
    status === 'rejected' ||
    status === 'pending' ||
    status === 'disputed'
  );
}

export function isResolvedPenaltyStatus(status: PenaltyStatus) {
  return (
    status === 'resolved' ||
    status === 'fulfilled' ||
    status === 'buyback_paid' ||
    status === 'waived'
  );
}

export function getPenaltyPrimaryActionLabel(type: PenaltyType) {
  switch (type) {
    case 'ice_cream':
      return 'I BOUGHT THE ICE CREAM';
    case 'squats_reel':
      return 'POST THE 50 SQUATS REEL';
    case 'custom_vote':
    default:
      return 'SUBMIT MY RESOLUTION';
  }
}

export function getPenaltyTypeLabel(type: PenaltyType) {
  switch (type) {
    case 'ice_cream':
      return 'Ice Cream Tax';
    case 'squats_reel':
      return '50 Squats Reel';
    case 'custom_vote':
      return 'Custom Pack Tax';
    case 'buyback':
    default:
      return 'Penalty';
  }
}

export function getPenaltyPrompt(type: PenaltyType, stakeDescription: string | null | undefined) {
  if (stakeDescription?.trim()) {
    return stakeDescription.trim();
  }

  switch (type) {
    case 'ice_cream':
      return 'Buy the pack the promised ice cream, then mark it completed.';
    case 'squats_reel':
      return 'Post the 50 squats reel and drop the public link here.';
    case 'custom_vote':
    default:
      return 'Explain how you settled the custom pack tax.';
  }
}

export function getPenaltyStatusLabel(status: PenaltyStatus) {
  switch (status) {
    case 'submitted':
      return 'Awaiting admin review';
    case 'rejected':
      return 'Rejected - resubmit';
    case 'resolved':
    case 'fulfilled':
    case 'buyback_paid':
    case 'waived':
      return 'Resolved';
    case 'disputed':
      return 'Disputed';
    case 'pending':
    case 'issued':
    default:
      return 'Action required';
  }
}

export function formatPenaltyShortfall(sessionsCompleted: number, sessionsRequired: number) {
  return `${sessionsCompleted}/${Math.max(1, sessionsRequired)} sessions logged`;
}

export function getPenaltySubmissionSummary(input: {
  resolutionType: string | null | undefined;
  payload: PenaltyResolutionPayload;
}) {
  if (input.resolutionType === 'reel_submitted') {
    return input.payload.social_url ? 'Reel link submitted' : 'Reel submission pending';
  }

  if (input.resolutionType === 'custom_resolution_submitted') {
    return input.payload.submission_note?.trim() || 'Custom resolution submitted';
  }

  if (input.resolutionType === 'ice_cream_confirmed') {
    return input.payload.submission_note?.trim() || 'Ice cream confirmed';
  }

  return null;
}

export function isMissingColumnError(error: unknown, columnName: string) {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: string; message?: string };
  return candidate.code === '42703' && candidate.message?.includes(columnName) === true;
}

export function isMissingTableError(error: unknown, tableName: string) {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: string; message?: string };
  return candidate.code === '42P01' && candidate.message?.includes(tableName) === true;
}
