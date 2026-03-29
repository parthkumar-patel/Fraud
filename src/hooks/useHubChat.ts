import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { HUB_MESSAGE_WITH_USER_SELECT, type HubMessageWithUser } from '@/lib/challengeData';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/store/authStore';

export type HubChatMessageType = 'text' | 'system' | 'proof_share' | 'roast';

export interface HubChatMessage extends HubMessageWithUser {
  authorLabel: string;
  isOwn: boolean;
  normalizedType: HubChatMessageType;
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

export function useHubChat(challengeId: string | null) {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const query = useQuery<HubChatMessage[]>({
    queryKey: queryKeys.hubChat(challengeId),
    enabled: !!challengeId,
    staleTime: 0,
    queryFn: async () => {
      if (!challengeId) return [];

      const { data, error } = await supabase
        .from('pack_messages')
        .select(HUB_MESSAGE_WITH_USER_SELECT)
        .eq('challenge_id', challengeId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      return ((data ?? []) as unknown as HubMessageWithUser[]).map((message) => ({
        ...message,
        authorLabel: getAuthorLabel(message),
        isOwn: !!user?.id && message.user_id === user.id,
        normalizedType: normalizeMessageType(message),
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

  return query;
}
