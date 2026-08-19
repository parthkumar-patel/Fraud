import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { AlertTriangle, Clock3, ShieldAlert, X } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useReckoningQueue, type ReckoningQueueItem } from '@/hooks/useReckoningQueue';
import { PenaltyReviewSheet } from '@/components/penalties/PenaltyReviewSheet';

function QueueMetric({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: number;
  tone?: 'default' | 'alert';
}) {
  return (
    <View style={[styles.metricCard, tone === 'alert' && styles.metricCardAlert]}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function QueueRow({
  item,
  onReview,
}: {
  item: ReckoningQueueItem;
  onReview: (item: ReckoningQueueItem) => void;
}) {
  const canReview =
    item.penalty?.status === 'submitted' ||
    item.penalty?.status === 'resolved' ||
    item.penalty?.status === 'rejected';

  return (
    <View style={styles.rowCard}>
      <View style={styles.rowTop}>
        <View style={styles.rowIdentity}>
          {item.avatarUrl ? (
            <Image source={{ uri: item.avatarUrl }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarInitial}>{item.displayName.charAt(0).toUpperCase()}</Text>
            </View>
          )}
          <View style={styles.rowCopy}>
            <Text style={styles.rowName}>{item.displayName}</Text>
            <Text style={styles.rowMeta}>
              {item.sessionsCompleted}/{item.sessionsRequired} sessions · {item.sessionsMissed}{' '}
              short
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.statusChip,
            item.status === 'warned' && styles.statusChipWarned,
            item.status === 'processed' && styles.statusChipProcessed,
          ]}
        >
          <Text style={styles.statusChipText}>{item.status.toUpperCase()}</Text>
        </View>
      </View>

      {item.penalty ? (
        <View style={styles.penaltyMetaCard}>
          <Text style={styles.penaltyMetaTitle}>
            {item.penalty.penaltyType.replace(/_/g, ' ').toUpperCase()}
          </Text>
          <Text style={styles.penaltyMetaBody}>
            {item.penalty.status.toUpperCase()}
            {item.penalty.reviewNotes ? ` · ${item.penalty.reviewNotes}` : ''}
          </Text>
        </View>
      ) : null}

      {canReview ? (
        <HapticPressable style={styles.reviewBtn} onPress={() => onReview(item)}>
          <Text style={styles.reviewBtnText}>Review penalty</Text>
        </HapticPressable>
      ) : null}
    </View>
  );
}

export function ReckoningQueueModal({
  visible,
  challengeId,
  onClose,
}: {
  visible: boolean;
  challengeId: string | null;
  onClose: () => void;
}) {
  const queueQuery = useReckoningQueue(challengeId);
  const [reviewItem, setReviewItem] = useState<ReckoningQueueItem | null>(null);

  const queueData = queueQuery.data;

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={onClose}
        presentationStyle="overFullScreen"
      >
        <Pressable style={styles.scrim} onPress={onClose}>
          <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
            <View style={styles.grabber} />
            <View style={styles.headerRow}>
              <View style={styles.headerCopy}>
                <Text style={styles.eyebrow}>Reckoning queue</Text>
                <Text style={styles.title}>Live queue state</Text>
                <Text style={styles.body}>
                  Admin-only queue for the next reckoning pass and linked penalty review.
                </Text>
              </View>
              <HapticPressable style={styles.closeBtn} onPress={onClose}>
                <X color={COLORS.text.muted} size={18} strokeWidth={2} />
              </HapticPressable>
            </View>

            <View style={styles.metricRow}>
              <QueueMetric label="Queued" value={queueData?.queuedCount ?? 0} />
              <QueueMetric label="Warned" value={queueData?.warnedCount ?? 0} tone="alert" />
              <QueueMetric label="Processed" value={queueData?.processedCount ?? 0} />
            </View>

            <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
              {queueQuery.isLoading ? (
                <View style={styles.emptyCard}>
                  <Clock3 color={COLORS.brand.gold} size={18} strokeWidth={2} />
                  <Text style={styles.emptyTitle}>Queue syncing</Text>
                  <Text style={styles.emptyBody}>
                    Pulling the current reckoning rows and linked penalty state.
                  </Text>
                </View>
              ) : queueQuery.isError ? (
                <View style={styles.emptyCard}>
                  <ShieldAlert color={COLORS.brand.red} size={18} strokeWidth={2} />
                  <Text style={styles.emptyTitle}>Queue unavailable</Text>
                  <Text style={styles.emptyBody}>
                    {queueQuery.error instanceof Error
                      ? queueQuery.error.message
                      : 'The reckoning queue could not be loaded.'}
                  </Text>
                </View>
              ) : queueData?.migrationBlocked ? (
                <View style={styles.emptyCard}>
                  <ShieldAlert color={COLORS.brand.red} size={18} strokeWidth={2} />
                  <Text style={styles.emptyTitle}>Queue migration still missing</Text>
                  <Text style={styles.emptyBody}>
                    Apply the latest Supabase migration before the live reckoning queue can load.
                  </Text>
                </View>
              ) : (queueData?.rows.length ?? 0) === 0 ? (
                <View style={styles.emptyCard}>
                  <AlertTriangle color={COLORS.brand.gold} size={18} strokeWidth={2} />
                  <Text style={styles.emptyTitle}>No at-risk members queued</Text>
                  <Text style={styles.emptyBody}>
                    The queue is clean right now. Run preview again if you want a fresh check.
                  </Text>
                </View>
              ) : (
                <View style={styles.rowList}>
                  {(queueData?.rows ?? []).map((item) => (
                    <QueueRow key={item.id} item={item} onReview={setReviewItem} />
                  ))}
                </View>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      <PenaltyReviewSheet
        visible={!!reviewItem}
        item={reviewItem}
        onClose={() => setReviewItem(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: COLORS.ui.overlayBlack65,
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '78%',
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
    textTransform: 'uppercase',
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
  metricRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  metricCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.md,
    gap: 4,
  },
  metricCardAlert: {
    borderColor: COLORS.border.fraud,
  },
  metricValue: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
  },
  metricLabel: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  scroll: {
    flex: 1,
  },
  emptyCard: {
    marginTop: SPACING.md,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.lg,
    gap: 8,
    alignItems: 'flex-start',
  },
  emptyTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
  },
  emptyBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  rowList: {
    paddingTop: SPACING.xs,
    gap: SPACING.sm,
  },
  rowCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  rowIdentity: {
    flex: 1,
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  avatarFallback: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.ui.overlayBlue30,
  },
  avatarInitial: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  rowCopy: {
    flex: 1,
    gap: 4,
  },
  rowName: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
  },
  rowMeta: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
  },
  statusChip: {
    alignSelf: 'flex-start',
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: COLORS.ui.overlayBlue30,
  },
  statusChipWarned: {
    borderColor: COLORS.border.fraud,
    backgroundColor: COLORS.ui.overlayRed40,
  },
  statusChipProcessed: {
    borderColor: COLORS.border.highlight,
  },
  statusChipText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  penaltyMetaCard: {
    borderRadius: RADIUS.lg,
    padding: SPACING.sm,
    backgroundColor: COLORS.bg.primary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    gap: 4,
  },
  penaltyMetaTitle: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  penaltyMetaBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 18,
  },
  reviewBtn: {
    minHeight: 40,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
  },
  reviewBtnText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
});
