import { useState } from 'react';
import { Alert } from 'react-native';
import { HubChatComposer } from '@/components/hub/HubChatComposer';
import { HubChatThread } from '@/components/hub/HubChatThread';
import { useHubPackContext } from '@/components/hub/HubPackContext';
import { type HubChatMessage } from '@/hooks/useHubChat';
import { useSendHubMessage } from '@/hooks/useSendHubMessage';

/** Scroll padding so the thread clears the floating composer (~mode row + compact input + gaps). */
/** Room for mode row + input + reply strip + small buffer above tab bar. */
const CHAT_COMPOSER_INSET = 132;

export function useHubChatPanel() {
  const { pack, packId } = useHubPackContext();
  const [replyTarget, setReplyTarget] = useState<HubChatMessage | null>(null);
  const sendMessage = useSendHubMessage();

  async function handleSubmit(payload: {
    content: string;
    messageType: 'text' | 'roast';
    replyToId?: string | null;
  }) {
    try {
      await sendMessage.mutateAsync({
        challengeId: packId,
        content: payload.content,
        messageType: payload.messageType,
        replyToId: payload.replyToId ?? null,
      });
      setReplyTarget(null);
    } catch (error) {
      Alert.alert(
        'Message failed',
        error instanceof Error ? error.message : 'The pack message could not be sent.',
      );
    }
  }

  return {
    body: (
      <HubChatThread
        replyTargetId={replyTarget?.id ?? null}
        onReplyToMessage={(message) => setReplyTarget(message)}
      />
    ),
    footer: pack ? (
      <HubChatComposer
        packName={pack.name}
        isSending={sendMessage.isPending}
        replyTarget={replyTarget}
        onClearReply={() => setReplyTarget(null)}
        onSubmit={handleSubmit}
      />
    ) : null,
    footerInset: CHAT_COMPOSER_INSET,
  };
}
