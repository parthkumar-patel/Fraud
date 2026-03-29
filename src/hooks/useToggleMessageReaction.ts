import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/store/authStore';
import {
  HUB_CHAT_REACTION_OPTIONS,
  type HubChatMessage,
  type HubChatReactionChip,
} from '@/hooks/useHubChat';

interface ToggleMessageReactionInput {
  challengeId: string;
  messageId: string;
  emoji: string;
  existingReactionId?: string | null;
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

function toggleReactionChip(
  chips: HubChatReactionChip[],
  emoji: string,
  isRemoving: boolean,
  optimisticReactionId: string,
) {
  const existingIndex = chips.findIndex((chip) => chip.emoji === emoji);
  const next = [...chips];

  if (existingIndex === -1) {
    if (isRemoving) return chips;

    next.push({
      emoji,
      count: 1,
      reactedByMe: true,
      ownReactionId: optimisticReactionId,
    });
    return sortReactionChips(next);
  }

  const existing = next[existingIndex];
  if (!existing) return chips;
  const nextCount = isRemoving ? existing.count - 1 : existing.count + 1;

  if (nextCount <= 0) {
    next.splice(existingIndex, 1);
    return next;
  }

  next[existingIndex] = {
    ...existing,
    count: nextCount,
    reactedByMe: !isRemoving,
    ownReactionId: isRemoving ? null : optimisticReactionId,
  };

  return sortReactionChips(next);
}

export function useToggleMessageReaction() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  return useMutation({
    mutationFn: async ({
      challengeId,
      messageId,
      emoji,
      existingReactionId,
    }: ToggleMessageReactionInput) => {
      if (!user?.id) {
        throw new Error('Sign in to react inside the pack chat.');
      }

      if (existingReactionId) {
        const { error } = await supabase
          .from('message_reactions')
          .delete()
          .eq('id', existingReactionId)
          .eq('user_id', user.id);

        if (error) throw error;
        return { challengeId, messageId, emoji, removed: true as const };
      }

      const { data, error } = await supabase
        .from('message_reactions')
        .insert({
          message_id: messageId,
          user_id: user.id,
          emoji,
        })
        .select('id')
        .single();

      if (error) {
        const duplicateInsert = error.code === '23505';
        if (duplicateInsert) {
          return { challengeId, messageId, emoji, removed: false as const };
        }

        throw error;
      }

      return {
        challengeId,
        messageId,
        emoji,
        removed: false as const,
        reactionId: data?.id ?? null,
      };
    },
    onMutate: async ({ challengeId, messageId, emoji, existingReactionId }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.hubChat(challengeId) });

      const previous = queryClient.getQueryData<HubChatMessage[]>(queryKeys.hubChat(challengeId));
      const optimisticReactionId =
        existingReactionId ?? `optimistic:${messageId}:${emoji}:${Date.now()}`;

      queryClient.setQueryData<HubChatMessage[]>(queryKeys.hubChat(challengeId), (current) => {
        if (!current) return current;

        return current.map((message) =>
          message.id === messageId
            ? {
                ...message,
                reactionChips: toggleReactionChip(
                  message.reactionChips,
                  emoji,
                  !!existingReactionId,
                  optimisticReactionId,
                ),
              }
            : message,
        );
      });

      return { previous, challengeId };
    },
    onError: (_error, _variables, context) => {
      if (!context) return;
      queryClient.setQueryData(queryKeys.hubChat(context.challengeId), context.previous);
    },
    onSettled: (_result, _error, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hubChat(variables.challengeId) });
    },
  });
}
