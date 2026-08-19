import { useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Check, RotateCcw, ShieldAlert, X } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import type { ReckoningQueueItem } from '@/hooks/useReckoningQueue';
import { useAdminReviewPenalty } from '@/hooks/useAdminReviewPenalty';
import { getPenaltySubmissionSummary, getPenaltyTypeLabel } from '@/lib/penalties';

export function PenaltyReviewSheet({
  visible,
  item,
  onClose,
}: {
  visible: boolean;
  item: ReckoningQueueItem | null;
  onClose: () => void;
}) {
  if (!item?.penalty) return null;
  const sheetKey = [
    item.id,
    item.penalty.id,
    item.penalty.status,
    item.penalty.reviewNotes ?? 'no-note',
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
        <PenaltyReviewSheetContent key={sheetKey} item={item} onClose={onClose} />
      </Pressable>
    </Modal>
  );
}

function PenaltyReviewSheetContent({
  item,
  onClose,
}: {
  item: ReckoningQueueItem;
  onClose: () => void;
}) {
  const adminReview = useAdminReviewPenalty();
  const [reviewNotes, setReviewNotes] = useState(item.penalty?.reviewNotes ?? '');

  if (!item.penalty) return null;
  const resolvedPenalty = item.penalty;

  async function submit(action: 'approve' | 'reject' | 'reopen') {
    try {
      await adminReview.mutateAsync({
        penaltyId: resolvedPenalty.id,
        challengeId: item.challengeId,
        action,
        reviewNotes,
      });
      onClose();
    } catch (error) {
      Alert.alert(
        'Penalty review failed',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  }

  const submissionSummary = getPenaltySubmissionSummary({
    resolutionType: resolvedPenalty.resolutionType,
    payload: resolvedPenalty.resolutionPayload,
  });

  const canApprove = resolvedPenalty.status === 'submitted';
  const canReject = resolvedPenalty.status === 'submitted';
  const canReopen = resolvedPenalty.status === 'resolved' || resolvedPenalty.status === 'rejected';

  return (
    <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
      <View style={styles.grabber} />
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>Admin review</Text>
          <Text style={styles.title}>{item.displayName.toUpperCase()}</Text>
          <Text style={styles.body}>
            {getPenaltyTypeLabel(resolvedPenalty.penaltyType)} · {item.sessionsMissed} session
            {item.sessionsMissed === 1 ? '' : 's'} missed
          </Text>
        </View>
        <HapticPressable style={styles.closeBtn} onPress={onClose}>
          <X color={COLORS.text.muted} size={18} strokeWidth={2} />
        </HapticPressable>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>{resolvedPenalty.status.toUpperCase()}</Text>
        {submissionSummary ? <Text style={styles.summaryBody}>{submissionSummary}</Text> : null}
        {resolvedPenalty.reviewNotes ? (
          <Text style={styles.summaryReview}>Current note: {resolvedPenalty.reviewNotes}</Text>
        ) : (
          <Text style={styles.summaryBody}>
            Use review notes when you reject or want to leave context for the pack.
          </Text>
        )}
      </View>

      <View style={styles.noteGroup}>
        <Text style={styles.noteLabel}>Review notes</Text>
        <TextInput
          value={reviewNotes}
          onChangeText={setReviewNotes}
          placeholder="Required for reject. Optional for approve or reopen."
          placeholderTextColor={COLORS.text.muted}
          multiline
          style={styles.noteInput}
        />
      </View>

      <View style={styles.actionColumn}>
        {canApprove ? (
          <HapticPressable
            style={[styles.actionBtn, styles.approveBtn]}
            disabled={adminReview.isPending}
            onPress={() => submit('approve')}
          >
            <Check color={COLORS.text.inverse} size={18} strokeWidth={2} />
            <Text style={styles.actionBtnText}>Approve resolution</Text>
          </HapticPressable>
        ) : null}

        {canReject ? (
          <HapticPressable
            style={[styles.actionBtn, styles.rejectBtn]}
            disabled={adminReview.isPending}
            onPress={() => submit('reject')}
          >
            <ShieldAlert color={COLORS.text.primary} size={18} strokeWidth={2} />
            <Text style={styles.rejectBtnText}>Reject and request resubmission</Text>
          </HapticPressable>
        ) : null}

        {canReopen ? (
          <HapticPressable
            style={[styles.actionBtn, styles.reopenBtn]}
            disabled={adminReview.isPending}
            onPress={() => submit('reopen')}
          >
            <RotateCcw color={COLORS.text.primary} size={18} strokeWidth={2} />
            <Text style={styles.reopenBtnText}>Reopen penalty</Text>
          </HapticPressable>
        ) : null}
      </View>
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
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  headerCopy: {
    flex: 1,
    gap: 4,
  },
  eyebrow: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
  },
  body: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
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
  summaryCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.md,
    gap: 6,
  },
  summaryTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  summaryBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  summaryReview: {
    color: COLORS.brand.red,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  noteGroup: {
    gap: 8,
  },
  noteLabel: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  noteInput: {
    minHeight: 110,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    textAlignVertical: 'top',
  },
  actionColumn: {
    gap: SPACING.sm,
  },
  actionBtn: {
    minHeight: 52,
    borderRadius: RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
  },
  approveBtn: {
    backgroundColor: COLORS.brand.gold,
  },
  rejectBtn: {
    backgroundColor: COLORS.ui.overlayRed40,
    borderWidth: 1,
    borderColor: COLORS.border.fraud,
  },
  reopenBtn: {
    backgroundColor: COLORS.bg.elevated,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  actionBtnText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  rejectBtnText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  reopenBtnText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
});
