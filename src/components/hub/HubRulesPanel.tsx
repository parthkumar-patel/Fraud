import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Clock3, MapPinned, ShieldAlert, Video } from 'lucide-react-native';
import { ReckoningQueueModal } from '@/components/hub/ReckoningQueueModal';
import { ActivePenaltyCard } from '@/components/penalties/ActivePenaltyCard';
import { PenaltyResolutionSheet } from '@/components/penalties/PenaltyResolutionSheet';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { HubPlaceholderCard } from '@/components/hub/HubPackScaffold';
import { useHubPackContext } from '@/components/hub/HubPackContext';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useMyActivePenalty } from '@/hooks/useMyActivePenalty';
import { useReckoningQueue } from '@/hooks/useReckoningQueue';
import { useRunReckoning } from '@/hooks/useRunReckoning';
import { useHubStats } from '@/hooks/useHubStats';
import { useUpdateHubRules } from '@/hooks/useUpdateHubRules';

function formatReckoningDay(day: number | null | undefined) {
  switch (day) {
    case 0:
      return 'Sunday';
    case 1:
      return 'Monday';
    case 2:
      return 'Tuesday';
    case 3:
      return 'Wednesday';
    case 4:
      return 'Thursday';
    case 5:
      return 'Friday';
    case 6:
      return 'Saturday';
    default:
      return 'Sunday';
  }
}

function formatHour(hour: number | null | undefined) {
  const normalizedHour = Math.max(0, Math.min(23, hour ?? 20));
  const suffix = normalizedHour >= 12 ? 'PM' : 'AM';
  const twelveHour = normalizedHour % 12 === 0 ? 12 : normalizedHour % 12;
  return `${twelveHour}:00 ${suffix}`;
}

function formatNextReckoning(day: number | null | undefined, hour: number | null | undefined) {
  const now = new Date();
  const target = new Date(now);
  const targetDay = day ?? 0;
  const targetHour = hour ?? 20;
  const daysUntil = (targetDay - now.getDay() + 7) % 7;

  target.setDate(now.getDate() + daysUntil);
  target.setHours(targetHour, 0, 0, 0);

  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 7);
  }

  return `${formatReckoningDay(targetDay)} ${formatHour(targetHour)}`;
}

function summarizeReckoning(
  mode: 'preview' | 'warn' | 'run',
  summaries: {
    candidateCount: number;
    warnedCount: number;
    processedCount: number;
    penaltyCount: number;
  }[],
) {
  const totals = summaries.reduce(
    (acc, item) => ({
      candidateCount: acc.candidateCount + item.candidateCount,
      warnedCount: acc.warnedCount + item.warnedCount,
      processedCount: acc.processedCount + item.processedCount,
      penaltyCount: acc.penaltyCount + item.penaltyCount,
    }),
    { candidateCount: 0, warnedCount: 0, processedCount: 0, penaltyCount: 0 },
  );

  if (mode === 'preview') {
    return `${totals.candidateCount} at-risk member${totals.candidateCount === 1 ? '' : 's'} queued for the next Sunday pass.`;
  }
  if (mode === 'warn') {
    return `${totals.warnedCount} member${totals.warnedCount === 1 ? '' : 's'} warned before reckoning.`;
  }
  return `${totals.processedCount} queue row${totals.processedCount === 1 ? '' : 's'} processed and ${totals.penaltyCount} ${totals.penaltyCount === 1 ? 'penalty' : 'penalties'} issued.`;
}

function RuleCard({
  title,
  subtitle,
  body,
  status,
  actionLabel,
  actionDisabled,
  onPressAction,
  icon,
  accent = 'gold',
}: {
  title: string;
  subtitle: string;
  body: string;
  status: string;
  actionLabel?: string;
  actionDisabled?: boolean;
  onPressAction?: () => void;
  icon: 'location' | 'video' | 'reckoning';
  accent?: 'gold' | 'red';
}) {
  const Icon = icon === 'location' ? MapPinned : icon === 'reckoning' ? Clock3 : Video;
  const accentColor = accent === 'red' ? COLORS.brand.red : COLORS.brand.gold;
  const accentBackground = accent === 'red' ? COLORS.ui.overlayRed40 : COLORS.ui.overlayGold20;

  return (
    <View style={styles.ruleCard}>
      <View style={styles.ruleHeader}>
        <View style={[styles.ruleIconWrap, { backgroundColor: accentBackground }]}>
          <Icon color={accentColor} size={20} strokeWidth={1.8} />
        </View>
        <View style={styles.ruleCopy}>
          <Text style={styles.ruleTitle}>{title}</Text>
          <Text style={styles.ruleSubtitle}>{subtitle}</Text>
        </View>
      </View>
      <Text style={styles.ruleBody}>{body}</Text>
      <View style={styles.ruleFooter}>
        <Text style={styles.ruleStatus}>{status}</Text>
        {actionLabel ? (
          <HapticPressable
            feedbackType="medium"
            disabled={actionDisabled}
            style={[styles.ruleAction, actionDisabled && styles.ruleActionDisabled]}
            onPress={onPressAction}
          >
            <Text style={[styles.ruleActionText, actionDisabled && styles.ruleActionTextDisabled]}>
              {actionLabel}
            </Text>
          </HapticPressable>
        ) : null}
      </View>
    </View>
  );
}

export function HubRulesPanel() {
  const [queueVisible, setQueueVisible] = useState(false);
  const [penaltySheetVisible, setPenaltySheetVisible] = useState(false);
  const {
    pack,
    packId,
    isAdmin,
    isLoading: isPackLoading,
    isError: isPackError,
    errorMessage,
  } = useHubPackContext();
  const statsQuery = useHubStats(packId);
  const updateRules = useUpdateHubRules(packId);
  const activePenaltyQuery = useMyActivePenalty(packId);
  const queueQuery = useReckoningQueue(isAdmin ? packId : null);
  const runReckoning = useRunReckoning(isAdmin ? packId : null);

  if (isPackLoading || statsQuery.isLoading) {
    return (
      <HubPlaceholderCard
        icon="shield"
        title="Syncing the protocol board"
        body="Loading the current rule set, reckoning window, and at-risk preview for this pack."
        cta="Protocol controls warming up"
      />
    );
  }

  if (isPackError || !pack) {
    return (
      <HubPlaceholderCard
        icon="shield"
        title="Protocol unavailable"
        body={errorMessage ?? 'This pack could not be loaded, so its current protocol is hidden.'}
        cta="Return to challenges"
      />
    );
  }

  if (statsQuery.isError || !statsQuery.data) {
    return (
      <HubPlaceholderCard
        icon="shield"
        title="Protocol failed to load"
        body={
          statsQuery.error instanceof Error
            ? statsQuery.error.message
            : 'The current rules could not be loaded.'
        }
        cta="Pull to refresh on the next sync"
      />
    );
  }

  const resolvedPack = pack;
  const atRiskMembers = statsQuery.data.members.filter(
    (member) => member.fraudStatus === 'at_risk' || member.fraudStatus === 'fraud',
  );

  async function toggleStrictMode() {
    try {
      await updateRules.mutateAsync({ strict_mode: !resolvedPack.strict_mode });
    } catch (error) {
      Alert.alert(
        'Strict mode update failed',
        error instanceof Error ? error.message : 'The rule could not be updated.',
      );
    }
  }

  async function toggleReckoning() {
    try {
      await updateRules.mutateAsync({
        reckoning_enabled: !resolvedPack.reckoning_enabled,
      });
    } catch (error) {
      Alert.alert(
        'Reckoning update failed',
        error instanceof Error ? error.message : 'The reckoning schedule could not be updated.',
      );
    }
  }

  const overrideVotes = Math.max(resolvedPack.manual_override_votes ?? 0, 1);
  const geofenceLabel = resolvedPack.geofence_name?.trim() || 'assigned pack zone';
  const geofenceRadius =
    resolvedPack.geofence_radius_m && resolvedPack.geofence_radius_m > 0
      ? `${resolvedPack.geofence_radius_m}m radius`
      : 'custom zone polygon';
  const nextReckoningLabel = formatNextReckoning(
    resolvedPack.reckoning_day,
    resolvedPack.reckoning_hour,
  );

  async function executeReckoning(mode: 'preview' | 'warn' | 'run') {
    try {
      const result = await runReckoning.mutateAsync({ mode });
      Alert.alert(
        mode === 'preview'
          ? 'Reckoning preview refreshed'
          : mode === 'warn'
            ? 'Warnings sent'
            : 'Reckoning processed',
        summarizeReckoning(mode, result.summaries),
      );
    } catch (error) {
      Alert.alert(
        'Reckoning action failed',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  }

  return (
    <View style={styles.panel}>
      <View style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <View style={styles.heroCopy}>
            <Text style={styles.heroEyebrow}>The protocol</Text>
            <Text style={styles.heroTitle}>Current enforcement for this pack</Text>
            <Text style={styles.heroBody}>
              Geofence enforcement, reckoning cadence, and penalty resolution now run through the
              real pack contract. Live-video proof is still fenced, but Sunday reckoning and manual
              consequence handling are active in this surface.
            </Text>
          </View>
          <View style={styles.heroBadge}>
            <ShieldAlert color={COLORS.brand.gold} size={16} strokeWidth={1.8} />
            <Text style={styles.heroBadgeText}>
              {resolvedPack.strict_mode ? 'Strict mode on' : 'Standard mode'}
            </Text>
          </View>
        </View>

        <View style={styles.heroControls}>
          <HapticPressable
            feedbackType="medium"
            disabled={!isAdmin || updateRules.isPending}
            style={[
              styles.controlButton,
              resolvedPack.strict_mode && styles.controlButtonActive,
              (!isAdmin || updateRules.isPending) && styles.controlButtonDisabled,
            ]}
            onPress={toggleStrictMode}
          >
            <Text
              style={[
                styles.controlButtonText,
                resolvedPack.strict_mode && styles.controlButtonTextActive,
              ]}
            >
              {isAdmin
                ? resolvedPack.strict_mode
                  ? 'Disable strict mode'
                  : 'Enable strict mode'
                : 'Admin-only control'}
            </Text>
          </HapticPressable>
        </View>
      </View>

      <RuleCard
        icon="location"
        title="Geofence validation"
        subtitle={geofenceLabel}
        body={`Workouts only count inside ${geofenceLabel}. The current zone uses ${geofenceRadius}, and manual proof overrides need ${overrideVotes} ${overrideVotes === 1 ? 'vote' : 'votes'} before the pack flips a review outcome.`}
        status={`Override threshold: ${overrideVotes} ${overrideVotes === 1 ? 'vote' : 'votes'}`}
      />

      <RuleCard
        icon="video"
        title="Proof capture path"
        subtitle={
          resolvedPack.proof_type === 'live_video'
            ? 'Live-video target state'
            : 'Current shipped build'
        }
        body={
          resolvedPack.proof_type === 'live_video'
            ? `The challenge is configured for live-video proof, but this build still fences that backend path until the Sprint 3 migration lands. Members should keep using the current local photo proof flow from the workout timer.`
            : `This challenge is still running on the shipped photo-proof path. Camera-roll bypasses stay blocked by the current flow guard, and live-video enforcement will land in the dedicated proof migration sprint.`
        }
        status={
          resolvedPack.strict_mode
            ? 'Strict review posture enabled'
            : 'Standard review posture enabled'
        }
      />

      <RuleCard
        icon="reckoning"
        title="Sunday reckoning"
        subtitle={`${formatReckoningDay(resolvedPack.reckoning_day)} cadence`}
        body={`Reckoning checks members against the ${resolvedPack.sessions_per_week} session weekly target every ${formatReckoningDay(resolvedPack.reckoning_day)} at ${formatHour(resolvedPack.reckoning_hour)}. Admins can preview the queue, warn at-risk members, and issue the real penalty flow from here without leaving Hub.`}
        status={
          resolvedPack.reckoning_enabled
            ? `Next pass: ${nextReckoningLabel}`
            : 'Reckoning is paused for this pack'
        }
        actionLabel={
          isAdmin
            ? resolvedPack.reckoning_enabled
              ? 'Pause reckoning'
              : 'Resume reckoning'
            : undefined
        }
        actionDisabled={!isAdmin || updateRules.isPending}
        onPressAction={toggleReckoning}
      />

      <View style={styles.penaltyCard}>
        <Text style={styles.penaltyEyebrow}>
          {isAdmin ? 'Reckoning control' : 'Penalty status'}
        </Text>
        <Text style={styles.penaltyTitle}>
          {isAdmin
            ? queueQuery.data?.migrationBlocked
              ? 'Queue migration still needs to land'
              : (queueQuery.data?.rows.length ?? 0) > 0
                ? `${queueQuery.data?.rows.length ?? 0} queue row${(queueQuery.data?.rows.length ?? 0) === 1 ? '' : 's'} tracked`
                : atRiskMembers.length === 0
                  ? 'No one is flirting with the line right now'
                  : `${atRiskMembers.length} member${atRiskMembers.length === 1 ? '' : 's'} need attention`
            : activePenaltyQuery.data
              ? 'You owe a real pack consequence'
              : 'No active consequence is assigned to you'}
        </Text>
        <Text style={styles.penaltyBody}>
          {isAdmin
            ? queueQuery.data?.migrationBlocked
              ? 'Apply the latest Supabase migration before the live reckoning queue can be viewed here.'
              : 'Preview the next Sunday pass, warn members before the lock hits, or process the queue into real penalties.'
            : activePenaltyQuery.data
              ? activePenaltyQuery.data.prompt
              : 'You are currently clear. If you miss cadence and the next reckoning runs, your active consequence will appear here.'}
        </Text>

        {isAdmin ? (
          <>
            <View style={styles.queueMetricRow}>
              <View style={styles.queueMetric}>
                <Text style={styles.queueMetricValue}>{queueQuery.data?.queuedCount ?? 0}</Text>
                <Text style={styles.queueMetricLabel}>Queued</Text>
              </View>
              <View style={styles.queueMetric}>
                <Text style={styles.queueMetricValue}>{queueQuery.data?.warnedCount ?? 0}</Text>
                <Text style={styles.queueMetricLabel}>Warned</Text>
              </View>
              <View style={styles.queueMetric}>
                <Text style={styles.queueMetricValue}>{queueQuery.data?.processedCount ?? 0}</Text>
                <Text style={styles.queueMetricLabel}>Processed</Text>
              </View>
            </View>

            <View style={styles.actionGrid}>
              <HapticPressable style={styles.primaryAction} onPress={() => setQueueVisible(true)}>
                <Text style={styles.primaryActionText}>View reckoning queue</Text>
              </HapticPressable>
              <HapticPressable
                style={styles.secondaryAction}
                disabled={runReckoning.isPending || queueQuery.data?.migrationBlocked}
                onPress={() => executeReckoning('preview')}
              >
                <Text style={styles.secondaryActionText}>Run test reckoning</Text>
              </HapticPressable>
              <HapticPressable
                style={styles.secondaryAction}
                disabled={runReckoning.isPending || queueQuery.data?.migrationBlocked}
                onPress={() => executeReckoning('warn')}
              >
                <Text style={styles.secondaryActionText}>Warn at-risk members</Text>
              </HapticPressable>
              <HapticPressable
                style={[styles.secondaryAction, styles.secondaryActionAlert]}
                disabled={runReckoning.isPending || queueQuery.data?.migrationBlocked}
                onPress={() => executeReckoning('run')}
              >
                <Text style={styles.secondaryActionText}>Issue penalties now</Text>
              </HapticPressable>
            </View>

            <View style={styles.penaltyList}>
              {(queueQuery.data?.rows.length ?? 0) > 0 ? (
                (queueQuery.data?.rows ?? []).slice(0, 4).map((row) => (
                  <View key={row.id} style={styles.penaltyRow}>
                    <View style={styles.penaltyNameWrap}>
                      <Text style={styles.penaltyName}>{row.displayName}</Text>
                      <Text style={styles.penaltyMeta}>
                        {row.sessionsCompleted}/{row.sessionsRequired} pace · {row.sessionsMissed}{' '}
                        short
                      </Text>
                    </View>
                    <View style={styles.penaltyStatusChip}>
                      <Text style={styles.penaltyStatusText}>{row.status.toUpperCase()}</Text>
                    </View>
                  </View>
                ))
              ) : atRiskMembers.length > 0 ? (
                atRiskMembers.slice(0, 4).map((member) => (
                  <View key={member.id} style={styles.penaltyRow}>
                    <View style={styles.penaltyNameWrap}>
                      <Text style={styles.penaltyName}>{member.displayName}</Text>
                      <Text style={styles.penaltyMeta}>
                        {member.sessionsCompleted}/
                        {Math.max(resolvedPack.sessions_per_week ?? 0, 1)} pace
                      </Text>
                    </View>
                    <View style={styles.penaltyStatusChip}>
                      <Text style={styles.penaltyStatusText}>
                        {member.fraudStatus === 'fraud' ? 'Fraud' : 'At risk'}
                      </Text>
                    </View>
                  </View>
                ))
              ) : (
                <View style={styles.safeRow}>
                  <Text style={styles.safeRowText}>
                    Pack is clean right now. Keep the cadence up and this panel will stay quiet.
                  </Text>
                </View>
              )}
            </View>
          </>
        ) : activePenaltyQuery.data ? (
          <ActivePenaltyCard
            penalty={activePenaltyQuery.data}
            onPress={() => setPenaltySheetVisible(true)}
          />
        ) : (
          <View style={styles.safeRow}>
            <Text style={styles.safeRowText}>
              Stay on pace and this sheet will remain empty. If a penalty is issued after reckoning,
              you can resolve it from here without leaving Hub.
            </Text>
          </View>
        )}
      </View>

      <ReckoningQueueModal
        visible={queueVisible}
        challengeId={isAdmin ? packId : null}
        onClose={() => setQueueVisible(false)}
      />
      <PenaltyResolutionSheet
        visible={penaltySheetVisible}
        penalty={activePenaltyQuery.data ?? null}
        onClose={() => setPenaltySheetVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: SPACING.lg,
  },
  heroCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  heroHeader: {
    gap: SPACING.md,
  },
  heroCopy: {
    gap: 6,
  },
  heroEyebrow: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  heroBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 21,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    minHeight: 30,
    paddingHorizontal: 10,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayGold20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroBadgeText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  heroControls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  controlButton: {
    minHeight: 44,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.primary,
    paddingHorizontal: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlButtonActive: {
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayGold20,
  },
  controlButtonDisabled: {
    opacity: 0.6,
  },
  controlButtonText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  controlButtonTextActive: {
    color: COLORS.brand.gold,
  },
  ruleCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  ruleHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  ruleIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleCopy: {
    flex: 1,
    gap: 2,
  },
  ruleTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  ruleSubtitle: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  ruleBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 21,
  },
  ruleFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    flexWrap: 'wrap',
  },
  ruleStatus: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  ruleAction: {
    minHeight: 34,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayGold20,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleActionDisabled: {
    opacity: 0.6,
  },
  ruleActionText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  ruleActionTextDisabled: {
    color: COLORS.text.secondary,
  },
  penaltyCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.fraud,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  penaltyEyebrow: {
    color: COLORS.brand.red,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  penaltyTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
  },
  penaltyBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 21,
  },
  queueMetricRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  queueMetric: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.primary,
    padding: SPACING.md,
    gap: 4,
  },
  queueMetricValue: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
  },
  queueMetricLabel: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  actionGrid: {
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  primaryAction: {
    minHeight: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
  },
  primaryActionText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  secondaryAction: {
    minHeight: 44,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
  },
  secondaryActionAlert: {
    borderColor: COLORS.border.fraud,
    backgroundColor: COLORS.ui.overlayRed40,
  },
  secondaryActionText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  penaltyList: {
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  penaltyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bg.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  penaltyNameWrap: {
    flex: 1,
    gap: 2,
  },
  penaltyName: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '800',
  },
  penaltyMeta: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  penaltyStatusChip: {
    minHeight: 26,
    paddingHorizontal: 10,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.fraud,
    backgroundColor: COLORS.ui.overlayRed40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  penaltyStatusText: {
    color: COLORS.brand.red,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  safeRow: {
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bg.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
  },
  safeRowText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
});
