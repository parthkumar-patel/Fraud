import { Alert, StyleSheet, Text, View } from 'react-native';
import { SmilePlus } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { HUB_CHAT_REACTION_OPTIONS, type HubChatReactionChip } from '@/hooks/useHubChat';
import { useToggleMessageReaction } from '@/hooks/useToggleMessageReaction';

function ReactionChip({
  emoji,
  count,
  isActive,
  onPress,
}: {
  emoji: string;
  count?: number;
  isActive?: boolean;
  onPress: () => void;
}) {
  return (
    <HapticPressable
      style={[styles.reactionChip, isActive && styles.reactionChipActive]}
      onPress={onPress}
    >
      <Text style={styles.reactionEmoji}>{emoji}</Text>
      {typeof count === 'number' ? (
        <Text style={[styles.reactionCount, isActive && styles.reactionCountActive]}>{count}</Text>
      ) : null}
    </HapticPressable>
  );
}

export function HubMessageReactions({
  challengeId,
  isOwn,
  isPickerOpen,
  messageId,
  onTogglePicker,
  reactionChips,
}: {
  challengeId: string;
  isOwn: boolean;
  isPickerOpen: boolean;
  messageId: string;
  onTogglePicker: () => void;
  reactionChips: HubChatReactionChip[];
}) {
  const toggleReaction = useToggleMessageReaction();

  async function handleToggle(emoji: string, existingReactionId?: string | null) {
    try {
      await toggleReaction.mutateAsync({
        challengeId,
        messageId,
        emoji,
        existingReactionId: existingReactionId ?? null,
      });
    } catch (error) {
      Alert.alert(
        'Reaction failed',
        error instanceof Error ? error.message : 'The chat reaction could not be updated.',
      );
    }
  }

  return (
    <View style={[styles.reactionsWrap, isOwn && styles.reactionsWrapOwn]}>
      <View style={[styles.reactionRow, isOwn && styles.reactionRowOwn]}>
        {reactionChips.map((chip) => (
          <ReactionChip
            key={`${messageId}:${chip.emoji}`}
            emoji={chip.emoji}
            count={chip.count}
            isActive={chip.reactedByMe}
            onPress={() => handleToggle(chip.emoji, chip.ownReactionId)}
          />
        ))}
        <HapticPressable
          style={[styles.pickerToggle, isPickerOpen && styles.pickerToggleActive]}
          onPress={onTogglePicker}
        >
          <SmilePlus
            color={isPickerOpen ? COLORS.text.inverse : COLORS.text.secondary}
            size={14}
            strokeWidth={2.2}
          />
          <Text style={[styles.pickerToggleText, isPickerOpen && styles.pickerToggleTextActive]}>
            React
          </Text>
        </HapticPressable>
      </View>

      {isPickerOpen ? (
        <View style={[styles.reactionPicker, isOwn && styles.reactionPickerOwn]}>
          {HUB_CHAT_REACTION_OPTIONS.map((emoji) => {
            const existingChip = reactionChips.find((chip) => chip.emoji === emoji) ?? null;
            return (
              <ReactionChip
                key={`${messageId}:picker:${emoji}`}
                emoji={emoji}
                isActive={!!existingChip?.reactedByMe}
                onPress={() => {
                  void handleToggle(emoji, existingChip?.ownReactionId);
                  onTogglePicker();
                }}
              />
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  reactionsWrap: {
    gap: 8,
  },
  reactionsWrapOwn: {
    alignItems: 'flex-end',
  },
  reactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  reactionRowOwn: {
    justifyContent: 'flex-end',
  },
  reactionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  reactionChipActive: {
    borderColor: COLORS.brand.gold,
    backgroundColor: COLORS.ui.overlayBlue30,
  },
  reactionEmoji: {
    fontSize: TYPOGRAPHY.sizes.small,
  },
  reactionCount: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
  },
  reactionCountActive: {
    color: COLORS.brand.gold,
  },
  pickerToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.ui.transparent,
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pickerToggleActive: {
    borderColor: COLORS.brand.gold,
    backgroundColor: COLORS.brand.gold,
  },
  pickerToggleText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
  },
  pickerToggleTextActive: {
    color: COLORS.text.inverse,
  },
  reactionPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  reactionPickerOwn: {
    justifyContent: 'flex-end',
  },
});
