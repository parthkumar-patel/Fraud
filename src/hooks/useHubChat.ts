import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import {
  HUB_MESSAGE_WITH_USER_SELECT,
  MESSAGE_REACTION_SELECT,
  type HubMessageReaction,
  type HubMessageWithUser,
} from '@/lib/challengeData';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/store/authStore';

export type HubChatMessageType = 'text' | 'system' | 'proof_share' | 'roast';
export const HUB_CHAT_REACTION_OPTIONS = ['🔥', '💀', '👀', '👏'] as const;

export interface HubChatReactionChip {
  emoji: string;
  count: number;
  reactedByMe: boolean;
  ownReactionId: string | null;
}

export interface HubChatMessage extends HubMessageWithUser {
  authorLabel: string;
  isOwn: boolean;
  normalizedType: HubChatMessageType;
  reactionChips: HubChatReactionChip[];
}

function normalizeMessageType(message: HubMessageWithUser): HubChatMessageType {
  if (message.message_type === 'proof_share') return 'proof_share';
  if (message.message_type === 'roast') return 'roast';
  if (message.is_system_message || message.message_type === 'system') return 'system';
  return 'text';
}

function getAuthorLabel(message: HubMessageWithUser) {
  if (message.is_system_message || message.message_type === 'system') {
    return 'System';
  }

  return (
    message.users?.display_name ??
    message.users?.username ??
    (message.user_id ? 'Pack Member' : 'Unknown')
  );
}

function sortReactionChips(chips: HubChatReactionChip[]) {
  return [...chips].sort((left, right) => {
    const leftOrder = HUB_CHAT_REACTION_OPTIONS.indexOf(
      left.emoji as (typeof HUB_CHAT_REACTION_OPTIONS)[number],
    );
    const rightOrder = HUB_CHAT_REACTION_OPTIONS.indexOf(
      right.emoji as (typeof HUB_CHAT_REACTION_OPTIONS)[number],
    );

    if (leftOrder !== -1 || rightOrder !== -1) {
      if (leftOrder === -1) return 1;
      if (rightOrder === -1) return -1;
      return leftOrder - rightOrder;
    }

    return left.emoji.localeCompare(right.emoji);
  });
}

function buildReactionLookup(
  reactions: HubMessageReaction[],
  currentUserId: string | null | undefined,
) {
  const byMessage = new Map<string, Map<string, HubChatReactionChip>>();

  for (const reaction of reactions) {
    const messageMap = byMessage.get(reaction.message_id) ?? new Map<string, HubChatReactionChip>();
    const existing = messageMap.get(reaction.emoji);

    if (existing) {
      existing.count += 1;
      if (currentUserId && reaction.user_id === currentUserId) {
        existing.reactedByMe = true;
        existing.ownReactionId = reaction.id;
      }
    } else {
      messageMap.set(reaction.emoji, {
        emoji: reaction.emoji,
        count: 1,
        reactedByMe: !!currentUserId && reaction.user_id === currentUserId,
        ownReactionId: currentUserId && reaction.user_id === currentUserId ? reaction.id : null,
      });
    }

    byMessage.set(reaction.message_id, messageMap);
  }

  return byMessage;
}

export function useHubChat(challengeId: string | null) {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const query = useQuery<HubChatMessage[]>({
    queryKey: queryKeys.hubChat(challengeId),
    enabled: !!challengeId,
    staleTime: 0,
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      if (!challengeId) return [];

      const { data, error } = await supabase
        .from('pack_messages')
        .select(HUB_MESSAGE_WITH_USER_SELECT)
        .eq('challenge_id', challengeId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const messages = (data ?? []) as unknown as HubMessageWithUser[];
      const messageIds = messages.map((message) => message.id);

      let reactionLookup = new Map<string, Map<string, HubChatReactionChip>>();

      if (messageIds.length > 0) {
        const { data: reactionData, error: reactionError } = await supabase
          .from('message_reactions')
          .select(MESSAGE_REACTION_SELECT)
          .in('message_id', messageIds);

        if (reactionError) throw reactionError;

        reactionLookup = buildReactionLookup(
          (reactionData ?? []) as unknown as HubMessageReaction[],
          user?.id ?? null,
        );
      }

      return messages.map((message) => ({
        ...message,
        authorLabel: getAuthorLabel(message),
        isOwn: !!user?.id && message.user_id === user.id,
        normalizedType: normalizeMessageType(message),
        reactionChips: sortReactionChips(
          Array.from(reactionLookup.get(message.id)?.values() ?? []),
        ),
      }));
    },
  });

  useEffect(() => {
    if (!challengeId) return;

    const channel = supabase
      .channel(`hubChat:${challengeId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'pack_messages',
          filter: `challenge_id=eq.${challengeId}`,
        },
        () => queryClient.invalidateQueries({ queryKey: queryKeys.hubChat(challengeId) }),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [challengeId, queryClient]);

  useEffect(() => {
    if (!challengeId) return;

    const messageIds = new Set((query.data ?? []).map((message) => message.id));
    const channel = supabase
      .channel(`hubChatReactions:${challengeId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'message_reactions',
        },
        (payload) => {
          const record = payload.eventType === 'DELETE' ? payload.old : payload.new;

          const messageId =
            record && typeof record === 'object' && 'message_id' in record
              ? String(record.message_id)
              : null;

          if (!messageId || !messageIds.has(messageId)) return;

          queryClient.invalidateQueries({ queryKey: queryKeys.hubChat(challengeId) });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [challengeId, query.data, queryClient]);

  return query;
}
