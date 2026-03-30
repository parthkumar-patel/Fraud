import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import {
  CHALLENGE_MEMBER_WITH_USER_SELECT,
  type ChallengeMemberWithUser,
} from '@/lib/challengeData';
import { queryKeys } from '@/lib/queryKeys';
import type { Database } from '@/types/database';

type ProofStatus = Database['public']['Tables']['proof_submissions']['Row']['status'];
type FraudStatus = Database['public']['Tables']['challenge_members']['Row']['fraud_status'];

interface ProofDigestRow {
  id: string;
  user_id: string;
  status: ProofStatus;
  created_at: string | null;
  session_date: string;
}

interface ActiveSessionRow {
  id: string;
  user_id: string;
  entered_at: string | null;
}

export interface HubStatsMemberRow {
  id: string;
  userId: string;
  displayName: string;
  role: 'admin' | 'member';
  sessionsCompleted: number;
  currentStreak: number;
  longestStreak: number;
  fraudStatus: FraudStatus;
  totalPenalties: number;
  approvedProofCount: number;
  pendingProofCount: number;
  flaggedProofCount: number;
  lastProofAt: string | null;
  isActiveNow: boolean;
}

export interface HubStatsData {
  memberCount: number;
  activeNowCount: number;
  verifiedProofCount: number;
  pendingProofCount: number;
  flaggedProofCount: number;
  cleanMemberCount: number;
  atRiskMemberCount: number;
  fraudMemberCount: number;
  totalSessionsCompleted: number;
  averageCurrentStreak: number;
  streakLeaderLabel: string;
  streakLeaderValue: number;
  latestProofAt: string | null;
  members: HubStatsMemberRow[];
}

function getMemberLabel(member: ChallengeMemberWithUser) {
  return member.users?.display_name?.trim() || member.users?.username?.trim() || 'Pack Member';
}

function buildDefaultCounts() {
  return {
    approvedProofCount: 0,
    pendingProofCount: 0,
    flaggedProofCount: 0,
    lastProofAt: null as string | null,
  };
}

export function useHubStats(challengeId: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery<HubStatsData>({
    queryKey: queryKeys.hubStats(challengeId),
    enabled: !!challengeId,
    staleTime: 15_000,
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      if (!challengeId) {
        throw new Error('Pack stats require a challenge ID.');
      }

      const [membersRes, proofsRes, activeSessionsRes] = await Promise.all([
        supabase
          .from('challenge_members')
          .select(CHALLENGE_MEMBER_WITH_USER_SELECT)
          .eq('challenge_id', challengeId),
        supabase
          .from('proof_submissions')
          .select('id, user_id, status, created_at, session_date')
          .eq('challenge_id', challengeId)
          .order('created_at', { ascending: false }),
        supabase
          .from('geofence_sessions')
          .select('id, user_id, entered_at')
          .eq('challenge_id', challengeId)
          .eq('status', 'active'),
      ]);

      if (membersRes.error) throw membersRes.error;
      if (proofsRes.error) throw proofsRes.error;
      if (activeSessionsRes.error) throw activeSessionsRes.error;

      const members = (membersRes.data ?? []) as unknown as ChallengeMemberWithUser[];
      const proofs = (proofsRes.data ?? []) as ProofDigestRow[];
      const activeSessions = (activeSessionsRes.data ?? []) as ActiveSessionRow[];

      const proofCountsByUser = new Map<string, ReturnType<typeof buildDefaultCounts>>();

      let verifiedProofCount = 0;
      let pendingProofCount = 0;
      let flaggedProofCount = 0;
      let latestProofAt: string | null = null;

      for (const proof of proofs) {
        const current = proofCountsByUser.get(proof.user_id) ?? buildDefaultCounts();

        if (!current.lastProofAt && proof.created_at) {
          current.lastProofAt = proof.created_at;
        }

        switch (proof.status) {
          case 'approved':
            current.approvedProofCount += 1;
            verifiedProofCount += 1;
            break;
          case 'rejected':
            current.flaggedProofCount += 1;
            flaggedProofCount += 1;
            break;
          case 'pending':
          case 'manual_review':
          case 'expired':
          default:
            current.pendingProofCount += 1;
            pendingProofCount += 1;
            break;
        }

        if (!latestProofAt && proof.created_at) {
          latestProofAt = proof.created_at;
        }

        proofCountsByUser.set(proof.user_id, current);
      }

      const activeUserIds = new Set(activeSessions.map((session) => session.user_id));
      const totals = {
        cleanMemberCount: 0,
        atRiskMemberCount: 0,
        fraudMemberCount: 0,
        totalSessionsCompleted: 0,
        totalCurrentStreak: 0,
      };

      const memberRows = members
        .map<HubStatsMemberRow>((member) => {
          const proofCounts = proofCountsByUser.get(member.user_id) ?? buildDefaultCounts();
          const fraudStatus = member.fraud_status ?? 'clean';

          switch (fraudStatus) {
            case 'fraud':
              totals.fraudMemberCount += 1;
              break;
            case 'at_risk':
              totals.atRiskMemberCount += 1;
              break;
            case 'clean':
            default:
              totals.cleanMemberCount += 1;
              break;
          }

          totals.totalSessionsCompleted += member.sessions_completed ?? 0;
          totals.totalCurrentStreak += member.current_streak ?? 0;

          return {
            id: member.id,
            userId: member.user_id,
            displayName: getMemberLabel(member),
            role: member.role === 'admin' ? 'admin' : 'member',
            sessionsCompleted: member.sessions_completed ?? 0,
            currentStreak: member.current_streak ?? 0,
            longestStreak: member.longest_streak ?? 0,
            fraudStatus,
            totalPenalties: member.total_penalties ?? 0,
            approvedProofCount: proofCounts.approvedProofCount,
            pendingProofCount: proofCounts.pendingProofCount,
            flaggedProofCount: proofCounts.flaggedProofCount,
            lastProofAt: proofCounts.lastProofAt,
            isActiveNow: activeUserIds.has(member.user_id),
          };
        })
        .sort((left, right) => {
          if (left.isActiveNow !== right.isActiveNow) {
            return left.isActiveNow ? -1 : 1;
          }

          if (left.sessionsCompleted !== right.sessionsCompleted) {
            return right.sessionsCompleted - left.sessionsCompleted;
          }

          if (left.currentStreak !== right.currentStreak) {
            return right.currentStreak - left.currentStreak;
          }

          if (left.role !== right.role) {
            return left.role === 'admin' ? -1 : 1;
          }

          return left.displayName.localeCompare(right.displayName);
        });

      const streakLeader = memberRows[0] ?? null;

      return {
        memberCount: memberRows.length,
        activeNowCount: activeUserIds.size,
        verifiedProofCount,
        pendingProofCount,
        flaggedProofCount,
        cleanMemberCount: totals.cleanMemberCount,
        atRiskMemberCount: totals.atRiskMemberCount,
        fraudMemberCount: totals.fraudMemberCount,
        totalSessionsCompleted: totals.totalSessionsCompleted,
        averageCurrentStreak:
          memberRows.length > 0 ? totals.totalCurrentStreak / memberRows.length : 0,
        streakLeaderLabel: streakLeader?.displayName ?? 'No streaks yet',
        streakLeaderValue: streakLeader?.currentStreak ?? 0,
        latestProofAt,
        members: memberRows,
      };
    },
  });

  useEffect(() => {
    if (!challengeId) return;

    const invalidate = () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.hubStats(challengeId) });

    const membersChannel = supabase
      .channel(`hubStats:members:${challengeId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'challenge_members',
          filter: `challenge_id=eq.${challengeId}`,
        },
        invalidate,
      )
      .subscribe();

    const proofsChannel = supabase
      .channel(`hubStats:proofs:${challengeId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'proof_submissions',
          filter: `challenge_id=eq.${challengeId}`,
        },
        invalidate,
      )
      .subscribe();

    const sessionsChannel = supabase
      .channel(`hubStats:sessions:${challengeId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'geofence_sessions',
          filter: `challenge_id=eq.${challengeId}`,
        },
        invalidate,
      )
      .subscribe();

    return () => {
      supabase.removeChannel(membersChannel);
      supabase.removeChannel(proofsChannel);
      supabase.removeChannel(sessionsChannel);
    };
  }, [challengeId, queryClient]);

  return query;
}
