import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import type { UserBrief } from '@/lib/challengeData';
import type { HubChatMessage, HubChatMessageType } from '@/hooks/useHubChat';
import { useAuthStore } from '@/store/authStore';

interface SendHubMessageInput {
  challengeId: string;
  content: string;
  messageType: Extract<HubChatMessageType, 'text' | 'roast'>;
  replyToId?: string | null;
}

function getCurrentUserLabel(user: User | null) {
  return (
    user?.user_metadata?.['display_name'] ??
    user?.user_metadata?.['username'] ??
    user?.email ??
    'You'
  );
}

function getCurrentUserBrief(user: User | null, authorLabel: string): UserBrief | null {
  if (!user?.id) return null;

  const username =
    typeof user.user_metadata?.['username'] === 'string'
      ? user.user_metadata['username']
      : (user.email ?? authorLabel);

  const displayName =
    typeof user.user_metadata?.['display_name'] === 'string'
      ? user.user_metadata['display_name']
      : authorLabel;

  return {
    id: user.id,
    username,
    display_name: displayName,
    avatar_url:
      typeof user.user_metadata?.['avatar_url'] === 'string'
        ? user.user_metadata['avatar_url']
        : null,
  };
}

export function useSendHubMessage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  return useMutation({
    mutationFn: async ({ challengeId, content, messageType, replyToId }: SendHubMessageInput) => {
      if (!user?.id) {
        throw new Error('You must be signed in to send a message.');
      }

      const trimmed = content.trim();
      if (!trimmed) {
        throw new Error('Message content cannot be empty.');
      }

      const { error } = await supabase.from('pack_messages').insert({
        challenge_id: challengeId,
        user_id: user.id,
        content: trimmed,
        reply_to_id: replyToId ?? null,
        message_type: messageType,
        is_system_message: false,
        metadata: {},
      });

      if (error) {
        throw error;
      }
    },
    onMutate: async ({ challengeId, content, messageType, replyToId }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.hubChat(challengeId) });

      const previousMessages =
        queryClient.getQueryData<HubChatMessage[]>(queryKeys.hubChat(challengeId)) ?? [];

      const authorLabel = getCurrentUserLabel(user);
      const optimisticUser = getCurrentUserBrief(user, authorLabel);
      const optimisticMessage: HubChatMessage = {
        id: `temp-${Date.now()}`,
        challenge_id: challengeId,
        user_id: user?.id ?? 'unknown-user',
        content: content.trim(),
        media_url: null,
        media_type: null,
        reply_to_id: replyToId ?? null,
        is_system_message: false,
        system_event_type: null,
        message_type: messageType,
        metadata: {},
        created_at: new Date().toISOString(),
        users: optimisticUser,
        authorLabel,
        isOwn: true,
        normalizedType: messageType,
        reactionChips: [],
      };

      queryClient.setQueryData<HubChatMessage[]>(queryKeys.hubChat(challengeId), [
        ...previousMessages,
        optimisticMessage,
      ]);

      return { previousMessages, challengeId };
    },
    onError: (_error, _variables, context) => {
      if (!context) return;
      queryClient.setQueryData(queryKeys.hubChat(context.challengeId), context.previousMessages);
    },
    onSettled: (_data, _error, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hubChat(variables.challengeId) });
    },
  });
}
