import { Alert, StyleSheet, Text, View } from 'react-native';
import { Clock3, MapPinned, ShieldAlert, Video } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { HubPlaceholderCard } from '@/components/hub/HubPackScaffold';
import { useHubPackContext } from '@/components/hub/HubPackContext';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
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

  return (
    <View style={styles.panel}>
      <View style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <View style={styles.heroCopy}>
            <Text style={styles.heroEyebrow}>The protocol</Text>
            <Text style={styles.heroTitle}>Current enforcement for this pack</Text>
            <Text style={styles.heroBody}>
              This board reflects the live schema only. Geofence and reckoning settings are active
              now, while the full live-video proof migration remains fenced until Sprint 3.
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
        body={`Reckoning checks members against the ${resolvedPack.sessions_per_week} session weekly target every ${formatReckoningDay(resolvedPack.reckoning_day)} at ${formatHour(resolvedPack.reckoning_hour)}. Until the dedicated reckoning queue exists, this preview stays data-driven instead of pretending the full queue UI is live.`}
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
        <Text style={styles.penaltyEyebrow}>Penalty preview</Text>
        <Text style={styles.penaltyTitle}>
          {atRiskMembers.length === 0
            ? 'No one is flirting with the line right now'
            : `${atRiskMembers.length} member${atRiskMembers.length === 1 ? '' : 's'} need attention`}
        </Text>
        <Text style={styles.penaltyBody}>
          The preview below is derived from current streak and session data only. It helps admins
          intervene early without claiming a not-yet-built reckoning queue exists.
        </Text>

        <View style={styles.penaltyList}>
          {atRiskMembers.length > 0 ? (
            atRiskMembers.slice(0, 4).map((member) => (
              <View key={member.id} style={styles.penaltyRow}>
                <View style={styles.penaltyNameWrap}>
                  <Text style={styles.penaltyName}>{member.displayName}</Text>
                  <Text style={styles.penaltyMeta}>
                    {member.sessionsCompleted}/{Math.max(resolvedPack.sessions_per_week ?? 0, 1)}{' '}
                    pace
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
      </View>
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
