import { Fragment, useMemo, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import {
  Camera,
  Clock3,
  LayoutPanelTop,
  ShieldAlert,
  Sparkles,
  Upload,
  Users,
  Video,
} from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { HubMessageReactions } from '@/components/hub/HubMessageReactions';
import { HubPlaceholderCard } from '@/components/hub/HubPackScaffold';
import { useHubPackContext } from '@/components/hub/HubPackContext';
import { type HubChatMessage, useHubChat } from '@/hooks/useHubChat';
import {
  getProofMediaLabel,
  normalizeProofMediaKind,
  readProofShareMediaMetadata,
} from '@/lib/media';

type TimelineEntry =
  | { type: 'date'; key: string; label: string }
  | { type: 'message'; key: string; message: HubChatMessage };

function formatDayLabel(value: string | null) {
  if (!value) return 'Unknown Day';

  const date = new Date(value);
  const today = new Date();
  const todayKey = today.toDateString();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === todayKey) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  });
}

function formatTimeLabel(value: string | null) {
  if (!value) return '';

  return new Date(value).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function buildTimeline(messages: HubChatMessage[]): TimelineEntry[] {
  const entries: TimelineEntry[] = [];
  let lastDayKey: string | null = null;

  for (const message of messages) {
    const dayKey = message.created_at ? new Date(message.created_at).toDateString() : 'unknown-day';
    if (dayKey !== lastDayKey) {
      lastDayKey = dayKey;
      entries.push({
        type: 'date',
        key: `day:${dayKey}`,
        label: formatDayLabel(message.created_at),
      });
    }

    entries.push({
      type: 'message',
      key: message.id,
      message,
    });
  }

  return entries;
}

function getMessageBody(message: HubChatMessage) {
  if (message.normalizedType === 'proof_share') {
    const proofCaption = getProofCaption(message);
    return proofCaption
      ? `Proof uploaded: ${proofCaption}`
      : message.content?.trim() || 'Proof uploaded to the pack feed.';
  }

  if (message.normalizedType === 'roast') {
    return message.content?.trim() || 'A roast landed in the chat.';
  }

  if (message.normalizedType === 'system') {
    return message.content?.trim() || 'System update posted to the pack.';
  }

  return message.content?.trim() || 'Message unavailable.';
}

function getProofCaption(message: HubChatMessage) {
  const caption = readProofShareMediaMetadata(message.metadata).caption;
  return typeof caption === 'string' ? caption.trim() : '';
}

function getProofMediaDetails(message: HubChatMessage) {
  const metadata = readProofShareMediaMetadata(message.metadata);
  const mediaType =
    typeof metadata.media_type === 'string' && metadata.media_type
      ? metadata.media_type
      : message.media_type;
  const mediaLabel = getProofMediaLabel(normalizeProofMediaKind(mediaType));
  const durationSec =
    typeof metadata.media_duration_sec === 'number' ? metadata.media_duration_sec : null;

  return {
    icon: mediaLabel === 'Video proof' ? Video : Camera,
    label: mediaLabel,
    durationLabel: durationSec ? `${Math.max(1, Math.round(durationSec / 60))} min` : null,
  };
}

function getSystemLabel(message: HubChatMessage) {
  if (message.system_event_type === 'fraud_alert') return 'Fraud Alert';
  if (message.system_event_type === 'fraud_declared') return 'Fraud Declared';
  if (message.system_event_type === 'member_joined') return 'Member Joined';
  if (message.system_event_type === 'challenge_launched') return 'Pack Launched';
  if (message.system_event_type === 'proof_shared') return 'Proof Shared';
  if (message.system_event_type === 'vault_asset_added') return 'Vault Update';
  if (message.system_event_type === 'reckoning_warning') return 'Reckoning Warning';
  if (message.system_event_type === 'reckoning_issued') return 'Penalty Issued';
  if (message.system_event_type === 'penalty_resolved') return 'Penalty Cleared';
  if (message.system_event_type === 'penalty_reopened') return 'Penalty Reopened';
  return 'System';
}

function getSystemVariant(message: HubChatMessage) {
  switch (message.system_event_type) {
    case 'fraud_alert':
    case 'fraud_declared':
    case 'reckoning_issued':
    case 'penalty_reopened':
      return 'alert' as const;
    case 'member_joined':
    case 'penalty_resolved':
      return 'member' as const;
    case 'challenge_launched':
      return 'launch' as const;
    case 'proof_shared':
      return 'proof' as const;
    case 'vault_asset_added':
      return 'vault' as const;
    case 'reckoning_warning':
      return 'warning' as const;
    default:
      return 'default' as const;
  }
}

export function HubChatThread({
  onReplyToMessage,
  replyTargetId,
}: {
  onReplyToMessage?: (message: HubChatMessage) => void;
  replyTargetId?: string | null;
}) {
  const {
    pack,
    packId,
    isLoading: isPackLoading,
    isError: isPackError,
    errorMessage,
  } = useHubPackContext();
  const chatQuery = useHubChat(packId);
  const [pickerMessageId, setPickerMessageId] = useState<string | null>(null);

  const timeline = useMemo(() => buildTimeline(chatQuery.data ?? []), [chatQuery.data]);
  const replyLookup = useMemo(
    () => new Map((chatQuery.data ?? []).map((message) => [message.id, message])),
    [chatQuery.data],
  );

  if (isPackLoading || chatQuery.isLoading) {
    return (
      <HubPlaceholderCard
        title="Syncing the pack channel"
        body="Pulling message history and live room status for this pack."
        cta="Realtime channel warming up"
      />
    );
  }

  if (isPackError || !pack) {
    return (
      <HubPlaceholderCard
        icon="shield"
        title="Pack access unavailable"
        body={
          errorMessage ?? 'You no longer have access to this pack or the pack could not be loaded.'
        }
        cta="Return to challenges"
      />
    );
  }

  if (chatQuery.isError) {
    return (
      <HubPlaceholderCard
        icon="shield"
        title="Chat failed to load"
        body={
          chatQuery.error instanceof Error
            ? chatQuery.error.message
            : 'The pack channel could not be loaded.'
        }
        cta="Retry"
        onPress={() => {
          void chatQuery.refetch();
        }}
      />
    );
  }

  if ((chatQuery.data?.length ?? 0) === 0) {
    return (
      <HubPlaceholderCard
        icon="panel"
        title="No messages yet"
        body="This pack is live, but the channel is still quiet. Launch, join, and proof-share events will start the thread."
        cta="Send the first message to wake the pack"
      />
    );
  }

  return (
    <View style={styles.threadWrap}>
      {timeline.map((entry) => {
        if (entry.type === 'date') {
          return (
            <View key={entry.key} style={styles.dateRow}>
              <View style={styles.dateLine} />
              <View style={styles.datePill}>
                <Text style={styles.datePillText}>{entry.label}</Text>
              </View>
              <View style={styles.dateLine} />
            </View>
          );
        }

        const { message } = entry;
        if (message.normalizedType === 'system') {
          const systemVariant = getSystemVariant(message);
          return (
            <View key={entry.key} style={styles.systemRow}>
              <View style={styles.systemLine} />
              <View
                style={[
                  styles.systemPill,
                  systemVariant === 'alert' && styles.systemPillAlert,
                  systemVariant === 'member' && styles.systemPillMember,
                  systemVariant === 'launch' && styles.systemPillLaunch,
                  systemVariant === 'proof' && styles.systemPillProof,
                  systemVariant === 'vault' && styles.systemPillVault,
                  systemVariant === 'warning' && styles.systemPillWarning,
                ]}
              >
                <View style={styles.systemPillInner}>
                  {systemVariant === 'alert' ? (
                    <ShieldAlert color={COLORS.brand.red} size={14} strokeWidth={2} />
                  ) : null}
                  {systemVariant === 'member' ? (
                    <Users color={COLORS.brand.green} size={14} strokeWidth={2} />
                  ) : null}
                  {systemVariant === 'launch' ? (
                    <Sparkles color={COLORS.brand.gold} size={14} strokeWidth={2} />
                  ) : null}
                  {systemVariant === 'proof' ? (
                    <Upload color={COLORS.brand.gold} size={14} strokeWidth={2} />
                  ) : null}
                  {systemVariant === 'vault' ? (
                    <LayoutPanelTop color={COLORS.brand.gold} size={14} strokeWidth={2} />
                  ) : null}
                  {systemVariant === 'warning' ? (
                    <Clock3 color={COLORS.brand.gold} size={14} strokeWidth={2} />
                  ) : null}
                  <Text
                    style={[
                      styles.systemPillText,
                      systemVariant === 'alert' && styles.systemPillTextAlert,
                      systemVariant === 'member' && styles.systemPillTextMember,
                      systemVariant === 'launch' && styles.systemPillTextLaunch,
                      systemVariant === 'proof' && styles.systemPillTextProof,
                      systemVariant === 'vault' && styles.systemPillTextProof,
                      systemVariant === 'warning' && styles.systemPillTextProof,
                    ]}
                  >
                    {getSystemLabel(message)}: {getMessageBody(message)}
                  </Text>
                </View>
              </View>
              <View style={styles.systemLine} />
            </View>
          );
        }

        const avatarUrl = message.users?.avatar_url;
        const initial = message.authorLabel.charAt(0).toUpperCase();
        const timeLabel = formatTimeLabel(message.created_at);
        const replyTarget = message.reply_to_id
          ? (replyLookup.get(message.reply_to_id) ?? null)
          : null;
        const isReplySelected = replyTargetId === message.id;
        const isPickerOpen = pickerMessageId === message.id;
        const proofMedia =
          message.normalizedType === 'proof_share' ? getProofMediaDetails(message) : null;
        const ProofMediaIcon = proofMedia?.icon ?? Camera;

        return (
          <Fragment key={entry.key}>
            <View style={[styles.messageRow, message.isOwn && styles.messageRowOwn]}>
              {!message.isOwn ? (
                <View style={styles.avatarShell}>
                  {avatarUrl ? (
                    <Image source={{ uri: avatarUrl }} style={styles.avatar} />
                  ) : (
                    <View style={[styles.avatar, styles.avatarFallback]}>
                      <Text style={styles.avatarFallbackText}>{initial}</Text>
                    </View>
                  )}
                </View>
              ) : null}

              <View style={[styles.messageStack, message.isOwn && styles.messageStackOwn]}>
                <View style={[styles.messageMetaRow, message.isOwn && styles.messageMetaRowOwn]}>
                  <Text style={[styles.messageAuthor, message.isOwn && styles.messageAuthorOwn]}>
                    {message.isOwn ? 'You' : message.authorLabel}
                  </Text>
                  <Text style={styles.messageTime}>{timeLabel}</Text>
                </View>

                <View
                  style={[
                    styles.messageBubble,
                    message.isOwn && styles.messageBubbleOwn,
                    message.normalizedType === 'proof_share' && styles.messageBubbleProof,
                    message.normalizedType === 'roast' && styles.messageBubbleRoast,
                  ]}
                >
                  {message.normalizedType === 'proof_share' ? (
                    <View style={styles.messageTypeRow}>
                      <Upload color={COLORS.brand.gold} size={14} strokeWidth={2} />
                      <Text style={styles.messageTypeText}>Proof Share</Text>
                    </View>
                  ) : null}
                  {message.normalizedType === 'roast' ? (
                    <View style={styles.messageTypeRow}>
                      <Sparkles color={COLORS.text.primary} size={14} strokeWidth={2} />
                      <Text style={[styles.messageTypeText, styles.messageTypeTextRoast]}>
                        Roast
                      </Text>
                    </View>
                  ) : null}
                  {replyTarget ? (
                    <View style={styles.replySnippet}>
                      <Text style={styles.replySnippetAuthor}>
                        {replyTarget.isOwn ? 'You' : replyTarget.authorLabel}
                      </Text>
                      <Text style={styles.replySnippetBody} numberOfLines={2}>
                        {getMessageBody(replyTarget)}
                      </Text>
                    </View>
                  ) : null}
                  <Text
                    style={[
                      styles.messageBody,
                      message.isOwn && styles.messageBodyOwn,
                      message.normalizedType === 'proof_share' && styles.messageBodyProof,
                    ]}
                  >
                    {getMessageBody(message)}
                  </Text>
                  {proofMedia ? (
                    <View style={styles.proofMetaRow}>
                      <View style={styles.proofMetaChip}>
                        <ProofMediaIcon color={COLORS.brand.gold} size={12} strokeWidth={2} />
                        <Text style={styles.proofMetaChipText}>{proofMedia.label}</Text>
                      </View>
                      {proofMedia.durationLabel ? (
                        <View style={styles.proofMetaChip}>
                          <Clock3 color={COLORS.text.secondary} size={12} strokeWidth={2} />
                          <Text style={styles.proofMetaChipText}>{proofMedia.durationLabel}</Text>
                        </View>
                      ) : null}
                    </View>
                  ) : null}
                </View>
                <View
                  style={[styles.messageActionsRow, message.isOwn && styles.messageActionsRowOwn]}
                >
                  <HapticPressable
                    style={[styles.replyBtn, isReplySelected && styles.replyBtnSelected]}
                    onPress={() => onReplyToMessage?.(message)}
                  >
                    <Text
                      style={[styles.replyBtnText, isReplySelected && styles.replyBtnTextSelected]}
                    >
                      {isReplySelected ? 'Replying' : 'Reply'}
                    </Text>
                  </HapticPressable>
                </View>
                <HubMessageReactions
                  challengeId={packId}
                  isOwn={message.isOwn}
                  isPickerOpen={isPickerOpen}
                  messageId={message.id}
                  onTogglePicker={() =>
                    setPickerMessageId((current) => (current === message.id ? null : message.id))
                  }
                  reactionChips={message.reactionChips}
                />
              </View>

              {message.isOwn ? (
                <View style={[styles.avatarShell, styles.avatarShellOwn]}>
                  {avatarUrl ? (
                    <Image source={{ uri: avatarUrl }} style={styles.avatar} />
                  ) : (
                    <View style={[styles.avatar, styles.avatarOwnFallback]}>
                      <Text style={styles.avatarOwnFallbackText}>{initial}</Text>
                    </View>
                  )}
                </View>
              ) : null}
            </View>
          </Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  threadWrap: {
    gap: SPACING.lg,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  dateLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border.default,
  },
  datePill: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  datePillText: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  systemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  systemLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border.default,
  },
  systemPill: {
    maxWidth: '78%',
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  systemPillAlert: {
    borderColor: COLORS.border.fraud,
    backgroundColor: COLORS.ui.overlayRed40,
  },
  systemPillMember: {
    borderColor: COLORS.border.verified,
    backgroundColor: COLORS.ui.overlayGreen10,
  },
  systemPillLaunch: {
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayBlue30,
  },
  systemPillProof: {
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.bg.elevated,
  },
  systemPillVault: {
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayBlue30,
  },
  systemPillWarning: {
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayGold20,
  },
  systemPillInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  systemPillText: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    textAlign: 'left',
    flexShrink: 1,
  },
  systemPillTextAlert: {
    color: COLORS.brand.red,
  },
  systemPillTextMember: {
    color: COLORS.brand.green,
  },
  systemPillTextLaunch: {
    color: COLORS.brand.gold,
  },
  systemPillTextProof: {
    color: COLORS.brand.gold,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  messageRowOwn: {
    justifyContent: 'flex-end',
  },
  avatarShell: {
    width: 40,
    alignItems: 'center',
  },
  avatarShellOwn: {
    justifyContent: 'flex-end',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
  },
  avatarFallback: {
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  avatarOwnFallback: {
    backgroundColor: COLORS.brand.gold,
    borderWidth: 2,
    borderColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarOwnFallbackText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  messageStack: {
    maxWidth: '78%',
    gap: 6,
  },
  messageStackOwn: {
    alignItems: 'flex-end',
  },
  messageMetaRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  messageMetaRowOwn: {
    justifyContent: 'flex-end',
  },
  messageAuthor: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  messageAuthorOwn: {
    color: COLORS.brand.gold,
  },
  messageTime: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '700',
  },
  messageBubble: {
    borderRadius: RADIUS.xl,
    borderTopLeftRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    gap: 6,
  },
  messageBubbleOwn: {
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: 8,
    backgroundColor: COLORS.ui.overlayBlue30,
    borderColor: COLORS.border.highlight,
  },
  messageBubbleProof: {
    backgroundColor: COLORS.bg.secondary,
    borderColor: COLORS.border.highlight,
  },
  messageBubbleRoast: {
    backgroundColor: COLORS.ui.overlayRed40,
    borderColor: COLORS.border.fraud,
  },
  messageTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  messageTypeText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  messageTypeTextRoast: {
    color: COLORS.text.primary,
  },
  replySnippet: {
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bg.primary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    gap: 2,
  },
  replySnippetAuthor: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  replySnippetBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 18,
  },
  messageBody: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    lineHeight: 22,
  },
  messageBodyOwn: {
    color: COLORS.text.primary,
  },
  messageBodyProof: {
    color: COLORS.text.primary,
  },
  proofMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  proofMetaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  proofMetaChipText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  messageActionsRow: {
    flexDirection: 'row',
  },
  messageActionsRowOwn: {
    justifyContent: 'flex-end',
  },
  replyBtn: {
    minHeight: 24,
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  replyBtnSelected: {
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayBlue30,
  },
  replyBtnText: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  replyBtnTextSelected: {
    color: COLORS.brand.gold,
  },
});
