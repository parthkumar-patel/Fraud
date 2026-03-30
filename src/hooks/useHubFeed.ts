import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import {
  PROOF_FEED_WITH_USER_SELECT,
  mapProofStatusToCard,
  mapProofStatusToDisplay,
  type FeedProofWithUser,
  type ProofCardStatus,
  type ProofDisplayStatus,
} from '@/lib/challengeData';
import { buildProofMediaDescriptor, type ProofMediaKind, type RenderMediaKind } from '@/lib/media';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/store/authStore';

interface FraudVoteRow {
  id: string;
  proof_id: string;
  voter_id: string;
  vote: string;
}

export interface HubFeedItem extends FeedProofWithUser {
  badgeLabel: ProofDisplayStatus;
  badgeTone: ProofCardStatus;
  displayMediaUrl: string | null;
  displayThumbnailUrl: string | null;
  hasMedia: boolean;
  mediaKind: ProofMediaKind;
  renderMediaKind: RenderMediaKind;
  flaggedByMe: boolean;
  fraudVoteCount: number;
}

function buildFraudVoteLookup(votes: FraudVoteRow[], currentUserId: string | null | undefined) {
  const fraudCounts = new Map<string, number>();
  const flaggedByMe = new Set<string>();

  for (const vote of votes) {
    if (vote.vote !== 'fraud' && vote.vote !== 'reject') continue;
    fraudCounts.set(vote.proof_id, (fraudCounts.get(vote.proof_id) ?? 0) + 1);
    if (currentUserId && vote.voter_id === currentUserId) {
      flaggedByMe.add(vote.proof_id);
    }
  }

  return {
    fraudCounts,
    flaggedByMe,
  };
}

function normalizeFeedItem(
  item: FeedProofWithUser,
  fraudCounts: Map<string, number>,
  flaggedByMe: Set<string>,
): HubFeedItem {
  const media = buildProofMediaDescriptor({
    mediaType: item.media_type,
    mediaUrl: item.media_url,
    thumbnailUrl: item.media_thumbnail_url,
    durationSec: item.media_duration_sec,
  });
  return {
    ...item,
    badgeLabel: mapProofStatusToDisplay(item.status),
    badgeTone: mapProofStatusToCard(item.status),
    displayMediaUrl: media.mediaUrl,
    displayThumbnailUrl: media.thumbnailUrl,
    hasMedia: media.hasMedia,
    mediaKind: media.proofKind,
    renderMediaKind: media.renderKind,
    flaggedByMe: flaggedByMe.has(item.id),
    fraudVoteCount: fraudCounts.get(item.id) ?? 0,
  };
}

export function useHubFeed(challengeId: string | null) {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const query = useQuery<HubFeedItem[]>({
    queryKey: queryKeys.hubFeed(challengeId),
    enabled: !!challengeId,
    staleTime: 0,
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      if (!challengeId) return [];

      const { data, error } = await supabase
        .from('proof_submissions')
        .select(PROOF_FEED_WITH_USER_SELECT)
        .eq('challenge_id', challengeId)
        .order('created_at', { ascending: false })
        .limit(40);

      if (error) throw error;

      const feedItems = (data ?? []) as unknown as FeedProofWithUser[];
      const proofIds = feedItems.map((item) => item.id);

      let fraudCounts = new Map<string, number>();
      let flaggedByMe = new Set<string>();

      if (proofIds.length > 0) {
        const { data: voteData, error: voteError } = await supabase
          .from('override_votes')
          .select('id, proof_id, voter_id, vote')
          .eq('challenge_id', challengeId)
          .in('proof_id', proofIds);

        if (voteError) throw voteError;

        const voteLookup = buildFraudVoteLookup(
          (voteData ?? []) as FraudVoteRow[],
          user?.id ?? null,
        );
        fraudCounts = voteLookup.fraudCounts;
        flaggedByMe = voteLookup.flaggedByMe;
      }

      return feedItems.map((item) => normalizeFeedItem(item, fraudCounts, flaggedByMe));
    },
  });

  useEffect(() => {
    if (!challengeId) return;

    const channel = supabase
      .channel(`hubFeed:${challengeId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'proof_submissions',
          filter: `challenge_id=eq.${challengeId}`,
        },
        () => queryClient.invalidateQueries({ queryKey: queryKeys.hubFeed(challengeId) }),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [challengeId, queryClient]);

  useEffect(() => {
    if (!challengeId) return;

    const channel = supabase
      .channel(`hubFeedVotes:${challengeId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'override_votes',
          filter: `challenge_id=eq.${challengeId}`,
        },
        () => queryClient.invalidateQueries({ queryKey: queryKeys.hubFeed(challengeId) }),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [challengeId, queryClient]);

  return query;
}
