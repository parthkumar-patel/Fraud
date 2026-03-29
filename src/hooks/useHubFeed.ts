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
import { queryKeys } from '@/lib/queryKeys';

export interface HubFeedItem extends FeedProofWithUser {
  badgeLabel: ProofDisplayStatus;
  badgeTone: ProofCardStatus;
  displayMediaUrl: string | null;
  displayThumbnailUrl: string | null;
  hasMedia: boolean;
  mediaKind: 'image' | 'video' | 'unknown';
}

function normalizeMediaKind(mediaType: string | null): HubFeedItem['mediaKind'] {
  if (!mediaType) return 'unknown';
  if (mediaType.startsWith('image')) return 'image';
  if (mediaType.startsWith('video')) return 'video';
  return 'unknown';
}

function normalizeFeedItem(item: FeedProofWithUser): HubFeedItem {
  const mediaKind = normalizeMediaKind(item.media_type);
  return {
    ...item,
    badgeLabel: mapProofStatusToDisplay(item.status),
    badgeTone: mapProofStatusToCard(item.status),
    displayMediaUrl: item.media_url,
    displayThumbnailUrl: item.media_thumbnail_url ?? item.media_url,
    hasMedia: !!(item.media_thumbnail_url ?? item.media_url),
    mediaKind,
  };
}

export function useHubFeed(challengeId: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery<HubFeedItem[]>({
    queryKey: queryKeys.hubFeed(challengeId),
    enabled: !!challengeId,
    staleTime: 0,
    queryFn: async () => {
      if (!challengeId) return [];

      const { data, error } = await supabase
        .from('proof_submissions')
        .select(PROOF_FEED_WITH_USER_SELECT)
        .eq('challenge_id', challengeId)
        .order('created_at', { ascending: false })
        .limit(40);

      if (error) throw error;

      return ((data ?? []) as unknown as FeedProofWithUser[]).map(normalizeFeedItem);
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

  return query;
}
