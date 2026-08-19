import { useState } from 'react';
import { Alert, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link2, Sparkles, X } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import type { ActivePenalty } from '@/hooks/useMyActivePenalty';
import { useResolvePenalty } from '@/hooks/useResolvePenalty';
import { getPenaltyPrimaryActionLabel } from '@/lib/penalties';

export function PenaltyResolutionSheet({
  visible,
  penalty,
  onClose,
}: {
  visible: boolean;
  penalty: ActivePenalty | null;
  onClose: () => void;
}) {
  if (!penalty) return null;
  const sheetKey = [
    penalty.id,
    penalty.status,
    penalty.resolutionSubmittedAt ?? 'draft',
    penalty.reviewNotes ?? 'no-note',
  ].join(':');

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      presentationStyle="overFullScreen"
    >
      <Pressable style={styles.scrim} onPress={onClose}>
        <PenaltyResolutionSheetContent key={sheetKey} penalty={penalty} onClose={onClose} />
      </Pressable>
    </Modal>
  );
}

function PenaltyResolutionSheetContent({
  penalty,
  onClose,
}: {
  penalty: ActivePenalty;
  onClose: () => void;
}) {
  const resolvePenalty = useResolvePenalty();
  const [socialUrl, setSocialUrl] = useState(penalty.resolutionPayload.social_url ?? '');
  const [submissionNote, setSubmissionNote] = useState(
    penalty.resolutionPayload.submission_note ?? '',
  );

  const isAwaitingReview = penalty.status === 'submitted';
  const requiresUrl = penalty.penaltyType === 'squats_reel';
  const requiresNote = penalty.penaltyType === 'custom_vote';

  async function handleSubmit() {
    try {
      await resolvePenalty.mutateAsync({
        penaltyId: penalty.id,
        challengeId: penalty.challengeId,
        action:
          penalty.penaltyType === 'ice_cream'
            ? 'ice_cream_confirmed'
            : penalty.penaltyType === 'squats_reel'
              ? 'reel_submitted'
              : 'custom_resolution_submitted',
        socialUrl: requiresUrl ? socialUrl : socialUrl.trim() || null,
        submissionNote:
          requiresNote || penalty.penaltyType === 'ice_cream' ? submissionNote : undefined,
      });

      Alert.alert('Penalty submitted', 'Your pack admins can review this resolution now.');
      onClose();
    } catch (error) {
      Alert.alert(
        'Penalty submission failed',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  }

  return (
    <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
      <View style={styles.grabber} />
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>Penalty live</Text>
          <Text style={styles.title}>{penalty.penaltyLabel.toUpperCase()}</Text>
          <Text style={styles.body}>
            {penalty.challengeName} · {penalty.shortfallLabel}
          </Text>
        </View>
        <HapticPressable style={styles.closeBtn} onPress={onClose}>
          <X color={COLORS.text.muted} size={18} strokeWidth={2} />
        </HapticPressable>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>{penalty.statusLabel}</Text>
        <Text style={styles.infoBody}>{penalty.prompt}</Text>
        {penalty.reviewNotes ? (
          <Text style={styles.reviewNote}>Admin note: {penalty.reviewNotes}</Text>
        ) : null}
        {penalty.resolutionSummary ? (
          <Text style={styles.reviewMeta}>{penalty.resolutionSummary}</Text>
        ) : null}
      </View>

      {requiresUrl ? (
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Reel link</Text>
          <View style={styles.inputWrap}>
            <Link2 color={COLORS.text.muted} size={16} strokeWidth={2} />
            <TextInput
              value={socialUrl}
              onChangeText={setSocialUrl}
              placeholder="https://instagram.com/... or https://tiktok.com/..."
              placeholderTextColor={COLORS.text.muted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType={Platform.OS === 'ios' ? 'url' : 'default'}
              style={styles.inlineInput}
              editable={!isAwaitingReview && !resolvePenalty.isPending}
            />
          </View>
        </View>
      ) : null}

      {requiresNote || penalty.penaltyType === 'ice_cream' ? (
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            {requiresNote ? 'How did you settle it?' : 'Optional note'}
          </Text>
          <TextInput
            value={submissionNote}
            onChangeText={setSubmissionNote}
            placeholder={
              requiresNote
                ? 'Explain how you handled the custom pack tax.'
                : 'Add context if you want the pack admin to see it.'
            }
            placeholderTextColor={COLORS.text.muted}
            multiline
            style={[styles.input, styles.textArea]}
            editable={!isAwaitingReview && !resolvePenalty.isPending}
          />
        </View>
      ) : null}

      {isAwaitingReview ? (
        <View style={styles.awaitingCard}>
          <Sparkles color={COLORS.brand.gold} size={16} strokeWidth={2} />
          <Text style={styles.awaitingText}>
            Submission is in review. You can resubmit if the admin rejects it.
          </Text>
        </View>
      ) : (
        <HapticPressable
          feedbackType="medium"
          style={[styles.primaryBtn, resolvePenalty.isPending && styles.primaryBtnDisabled]}
          onPress={handleSubmit}
          disabled={resolvePenalty.isPending}
        >
          <Text style={styles.primaryBtnText}>
            {resolvePenalty.isPending
              ? 'Submitting...'
              : getPenaltyPrimaryActionLabel(penalty.penaltyType)}
          </Text>
        </HapticPressable>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: COLORS.ui.overlayBlack65,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: COLORS.bg.secondary,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xl,
    gap: SPACING.md,
  },
  grabber: {
    alignSelf: 'center',
    width: 48,
    height: 5,
    borderRadius: 999,
    backgroundColor: COLORS.border.default,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  headerCopy: {
    flex: 1,
    gap: 4,
  },
  eyebrow: {
    color: COLORS.brand.red,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
  },
  title: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  body: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 21,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  infoCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.md,
    gap: 6,
  },
  infoTitle: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  infoBody: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 21,
  },
  reviewNote: {
    color: COLORS.brand.red,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  reviewMeta: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  inputWrap: {
    minHeight: 52,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    minHeight: 52,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    paddingHorizontal: SPACING.md,
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    flex: 1,
  },
  inlineInput: {
    flex: 1,
    minHeight: 44,
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    paddingVertical: 0,
  },
  textArea: {
    minHeight: 110,
    paddingTop: SPACING.md,
    textAlignVertical: 'top',
  },
  awaitingCard: {
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    backgroundColor: COLORS.ui.overlayBlue30,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  awaitingText: {
    flex: 1,
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  primaryBtn: {
    minHeight: 56,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  primaryBtnDisabled: {
    opacity: 0.7,
  },
  primaryBtnText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
});
