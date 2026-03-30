import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';
import { Reply, Send, Sparkles, X } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import type { HubChatMessage } from '@/hooks/useHubChat';

type ComposeMode = 'text' | 'roast';

interface HubChatComposerProps {
  packName: string;
  isSending: boolean;
  replyTarget: HubChatMessage | null;
  onClearReply: () => void;
  onSubmit: (payload: {
    content: string;
    messageType: ComposeMode;
    replyToId?: string | null;
  }) => Promise<void> | void;
}

function getReplyLabel(message: HubChatMessage | null) {
  if (!message) return '';
  const body = message.content?.trim() || 'Message';
  return `${message.authorLabel}: ${body}`.slice(0, 92);
}

export function HubChatComposer({
  packName,
  isSending,
  replyTarget,
  onClearReply,
  onSubmit,
}: HubChatComposerProps) {
  const [text, setText] = useState('');
  const [mode, setMode] = useState<ComposeMode>('text');

  const isDisabled = useMemo(() => text.trim().length === 0 || isSending, [isSending, text]);

  async function handleSubmit() {
    const content = text.trim();
    if (!content || isSending) return;

    await onSubmit({
      content,
      messageType: mode,
      replyToId: replyTarget?.id ?? null,
    });

    setText('');
    setMode('text');
  }

  return (
    <View style={styles.shell}>
      {replyTarget ? (
        <View style={styles.replyPreview}>
          <View style={styles.replyCopyWrap}>
            <View style={styles.replyLabelRow}>
              <Reply color={COLORS.brand.gold} size={13} strokeWidth={2} />
              <Text style={styles.replyLabel}>Replying</Text>
            </View>
            <Text style={styles.replyValue}>{getReplyLabel(replyTarget)}</Text>
          </View>
          <HapticPressable style={styles.replyDismissBtn} onPress={onClearReply}>
            <X color={COLORS.text.muted} size={14} strokeWidth={2} />
          </HapticPressable>
        </View>
      ) : null}

      <View style={styles.modeRow}>
        <HapticPressable
          style={[styles.modeChip, mode === 'text' && styles.modeChipSelected]}
          onPress={() => setMode('text')}
        >
          <Text style={[styles.modeChipText, mode === 'text' && styles.modeChipTextSelected]}>
            Message
          </Text>
        </HapticPressable>
        <HapticPressable
          style={[styles.modeChip, mode === 'roast' && styles.modeChipRoast]}
          onPress={() => setMode('roast')}
        >
          <Sparkles
            color={mode === 'roast' ? COLORS.text.primary : COLORS.text.muted}
            size={13}
            strokeWidth={2}
          />
          <Text style={[styles.modeChipText, mode === 'roast' && styles.modeChipTextRoast]}>
            Roast
          </Text>
        </HapticPressable>
      </View>

      <View style={styles.inputShell}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={`MESSAGE ${packName.toUpperCase()}`}
          placeholderTextColor={COLORS.text.muted}
          multiline
          style={styles.input}
        />
        <HapticPressable
          style={[styles.sendBtn, isDisabled && styles.sendBtnDisabled]}
          onPress={() => void handleSubmit()}
          disabled={isDisabled}
        >
          {isSending ? (
            <ActivityIndicator color={COLORS.text.inverse} />
          ) : (
            <Send color={COLORS.text.inverse} size={16} strokeWidth={2.4} />
          )}
        </HapticPressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    gap: SPACING.sm,
  },
  replyPreview: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.bg.elevated,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  replyCopyWrap: {
    flex: 1,
    gap: 4,
  },
  replyLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  replyLabel: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  replyValue: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 18,
  },
  replyDismissBtn: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg.primary,
  },
  modeRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  modeChip: {
    minHeight: 34,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modeChipSelected: {
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayBlue30,
  },
  modeChipRoast: {
    borderColor: COLORS.border.fraud,
    backgroundColor: COLORS.ui.overlayRed40,
  },
  modeChipText: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  modeChipTextSelected: {
    color: COLORS.brand.gold,
  },
  modeChipTextRoast: {
    color: COLORS.text.primary,
  },
  inputShell: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
    paddingVertical: SPACING.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  input: {
    flex: 1,
    minHeight: 36,
    maxHeight: 120,
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
    lineHeight: 20,
    paddingTop: 4,
    paddingBottom: 4,
    marginVertical: 0,
    textAlignVertical: 'center',
  },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
});
