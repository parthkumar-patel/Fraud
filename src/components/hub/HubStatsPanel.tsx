import { StyleSheet, Text, View } from 'react-native';
import { Activity, ShieldAlert, Target, Trophy, Users } from 'lucide-react-native';
import { HubPlaceholderCard } from '@/components/hub/HubPackScaffold';
import { useHubPackContext } from '@/components/hub/HubPackContext';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useHubStats, type HubStatsMemberRow } from '@/hooks/useHubStats';

function formatRelativeTime(iso: string | null) {
  if (!iso) return 'No proof yet';

  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMinutes = Math.max(1, Math.round(diffMs / 60_000));

  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.round(diffHours / 24);
  return `${diffDays}d ago`;
}

function getRiskTone(status: HubStatsMemberRow['fraudStatus']) {
  switch (status) {
    case 'fraud':
      return {
        label: 'Fraud',
        textColor: COLORS.brand.red,
        borderColor: COLORS.border.fraud,
        backgroundColor: COLORS.ui.overlayRed40,
      };
    case 'at_risk':
      return {
        label: 'At risk',
        textColor: COLORS.brand.gold,
        borderColor: COLORS.border.highlight,
        backgroundColor: COLORS.ui.overlayGold20,
      };
    case 'clean':
    default:
      return {
        label: 'Clean',
        textColor: COLORS.brand.green,
        borderColor: COLORS.border.verified,
        backgroundColor: COLORS.ui.overlayGreen10,
      };
  }
}

function StatCard({
  icon,
  label,
  value,
  helper,
  accent = 'gold',
}: {
  icon: 'members' | 'activity' | 'trophy' | 'shield';
  label: string;
  value: string;
  helper: string;
  accent?: 'gold' | 'blue' | 'red' | 'green';
}) {
  const Icon =
    icon === 'members'
      ? Users
      : icon === 'activity'
        ? Activity
        : icon === 'shield'
          ? ShieldAlert
          : Trophy;

  const accentColor =
    accent === 'red'
      ? COLORS.brand.red
      : accent === 'green'
        ? COLORS.brand.green
        : accent === 'blue'
          ? COLORS.brand.blue
          : COLORS.brand.gold;

  const accentBackground =
    accent === 'red'
      ? COLORS.ui.overlayRed40
      : accent === 'green'
        ? COLORS.ui.overlayGreen10
        : accent === 'blue'
          ? COLORS.ui.overlayBlue30
          : COLORS.ui.overlayGold20;

  return (
    <View style={styles.statCard}>
      <View style={[styles.statIconWrap, { backgroundColor: accentBackground }]}>
        <Icon color={accentColor} size={18} strokeWidth={1.9} />
      </View>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statHelper}>{helper}</Text>
    </View>
  );
}

export function HubStatsPanel() {
  const {
    pack,
    packId,
    isLoading: isPackLoading,
    isError: isPackError,
    errorMessage,
  } = useHubPackContext();
  const statsQuery = useHubStats(packId);

  if (isPackLoading || statsQuery.isLoading) {
    return (
      <HubPlaceholderCard
        title="Syncing pack stats"
        body="Computing member pacing, streak leaders, and live protocol risk from the current pack data."
        cta="Stats model warming up"
      />
    );
  }

  if (isPackError || !pack) {
    return (
      <HubPlaceholderCard
        icon="shield"
        title="Pack stats unavailable"
        body={
          errorMessage ?? 'This pack could not be loaded, so its live stats cannot be rendered.'
        }
        cta="Return to challenges"
      />
    );
  }

  if (statsQuery.isError || !statsQuery.data) {
    return (
      <HubPlaceholderCard
        icon="shield"
        title="Stats failed to load"
        body={
          statsQuery.error instanceof Error
            ? statsQuery.error.message
            : 'The live pack stats could not be loaded.'
        }
        cta="Pull to refresh on the next sync"
      />
    );
  }

  if (statsQuery.data.memberCount === 0) {
    return (
      <HubPlaceholderCard
        icon="trophy"
        title="No members in this pack yet"
        body="Invite a first member to unlock pacing, streak tracking, and the risk board."
        cta="Share the invite link from Challenges"
      />
    );
  }

  const targetSessions = Math.max(pack.sessions_per_week ?? 0, 1);
  const membersOnPace = statsQuery.data.members.filter(
    (member) => member.sessionsCompleted >= targetSessions,
  ).length;
  const averageSessions =
    statsQuery.data.memberCount > 0
      ? statsQuery.data.totalSessionsCompleted / statsQuery.data.memberCount
      : 0;

  return (
    <View style={styles.panel}>
      <View style={styles.heroCard}>
        <View style={styles.heroCopy}>
          <Text style={styles.heroEyebrow}>Pack cadence</Text>
          <Text style={styles.heroValue}>
            {membersOnPace}/{statsQuery.data.memberCount}
          </Text>
          <Text style={styles.heroTitle}>members on pace this week</Text>
          <Text style={styles.heroBody}>
            Target is {targetSessions} verified {targetSessions === 1 ? 'session' : 'sessions'} at{' '}
            {pack.min_session_minutes} minutes minimum. Latest feed movement:{' '}
            {formatRelativeTime(statsQuery.data.latestProofAt)}.
          </Text>
        </View>
        <View style={styles.heroChipRow}>
          <View style={styles.heroChip}>
            <Target color={COLORS.brand.gold} size={13} strokeWidth={2} />
            <Text style={styles.heroChipText}>{pack.min_session_minutes} min floor</Text>
          </View>
          <View style={styles.heroChip}>
            <Activity color={COLORS.brand.green} size={13} strokeWidth={2} />
            <Text style={styles.heroChipText}>
              {statsQuery.data.activeNowCount} active right now
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <StatCard
          icon="members"
          label="Pack size"
          value={String(statsQuery.data.memberCount)}
          helper={`${statsQuery.data.cleanMemberCount} clean right now`}
        />
        <StatCard
          icon="activity"
          label="Live sessions"
          value={String(statsQuery.data.activeNowCount)}
          helper={`${averageSessions.toFixed(1)} avg verified sessions`}
          accent="green"
        />
        <StatCard
          icon="trophy"
          label="Verified proofs"
          value={String(statsQuery.data.verifiedProofCount)}
          helper={`${statsQuery.data.pendingProofCount} still under review`}
          accent="blue"
        />
        <StatCard
          icon="shield"
          label="Risk board"
          value={String(statsQuery.data.atRiskMemberCount + statsQuery.data.fraudMemberCount)}
          helper={`${statsQuery.data.flaggedProofCount} rejected proof submissions`}
          accent="red"
        />
      </View>

      <View style={styles.highlightCard}>
        <View style={styles.highlightHeader}>
          <Text style={styles.highlightLabel}>Streak leader</Text>
          <Text style={styles.highlightBadge}>
            {statsQuery.data.streakLeaderValue} day
            {statsQuery.data.streakLeaderValue === 1 ? '' : 's'}
          </Text>
        </View>
        <Text style={styles.highlightTitle}>{statsQuery.data.streakLeaderLabel}</Text>
        <Text style={styles.highlightBody}>
          Pack average streak is {statsQuery.data.averageCurrentStreak.toFixed(1)} days. Keep the
          feed moving so the whole squad stays above the reckoning line.
        </Text>
      </View>

      <View style={styles.memberSection}>
        <Text style={styles.sectionTitle}>Member breakdown</Text>
        <Text style={styles.sectionSubtitle}>
          Live ranking combines sessions completed, current streak, and active-now presence.
        </Text>

        <View style={styles.memberList}>
          {statsQuery.data.members.map((member, index) => {
            const riskTone = getRiskTone(member.fraudStatus);
            const targetGap = Math.max(targetSessions - member.sessionsCompleted, 0);
            return (
              <View key={member.id} style={styles.memberCard}>
                <View style={styles.memberRank}>
                  <Text style={styles.memberRankText}>{index + 1}</Text>
                </View>
                <View style={styles.memberCopy}>
                  <View style={styles.memberHeaderRow}>
                    <Text style={styles.memberName}>{member.displayName}</Text>
                    {member.isActiveNow ? (
                      <View style={styles.livePill}>
                        <View style={styles.livePillDot} />
                        <Text style={styles.livePillText}>Live</Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={styles.memberMetaRow}>
                    <Text style={styles.memberMetaText}>
                      {member.sessionsCompleted}/{targetSessions} pace
                    </Text>
                    <Text style={styles.memberMetaDivider}>·</Text>
                    <Text style={styles.memberMetaText}>{member.currentStreak} day streak</Text>
                    <Text style={styles.memberMetaDivider}>·</Text>
                    <Text style={styles.memberMetaText}>
                      {formatRelativeTime(member.lastProofAt)}
                    </Text>
                  </View>
                  <View style={styles.memberChipRow}>
                    <View
                      style={[
                        styles.statusChip,
                        {
                          borderColor: riskTone.borderColor,
                          backgroundColor: riskTone.backgroundColor,
                        },
                      ]}
                    >
                      <Text style={[styles.statusChipText, { color: riskTone.textColor }]}>
                        {riskTone.label}
                      </Text>
                    </View>
                    <View style={styles.secondaryChip}>
                      <Text style={styles.secondaryChipText}>
                        {member.role === 'admin' ? 'Protocol owner' : 'Member'}
                      </Text>
                    </View>
                    <View style={styles.secondaryChip}>
                      <Text style={styles.secondaryChipText}>
                        {targetGap === 0 ? 'On pace' : `${targetGap} short`}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            );
          })}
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
  heroValue: {
    color: COLORS.text.primary,
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: -1.4,
  },
  heroTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  heroBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 21,
  },
  heroChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  heroChip: {
    minHeight: 30,
    paddingHorizontal: 10,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroChipText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  statCard: {
    flexBasis: '47%',
    flexGrow: 1,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.md,
    gap: 6,
  },
  statIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  statValue: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  statHelper: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    lineHeight: 17,
  },
  highlightCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  highlightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  highlightLabel: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  highlightBadge: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  highlightTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
  },
  highlightBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 21,
  },
  memberSection: {
    gap: SPACING.sm,
  },
  sectionTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  sectionSubtitle: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  memberList: {
    gap: SPACING.md,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.md,
  },
  memberRank: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bg.primary,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberRankText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  memberCopy: {
    flex: 1,
    gap: SPACING.xs,
  },
  memberHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  memberName: {
    flex: 1,
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
  },
  livePill: {
    minHeight: 24,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayGreen10,
    borderWidth: 1,
    borderColor: COLORS.border.verified,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  livePillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.brand.green,
  },
  livePillText: {
    color: COLORS.brand.green,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  memberMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  memberMetaText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  memberMetaDivider: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
  },
  memberChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  statusChip: {
    minHeight: 26,
    paddingHorizontal: 10,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusChipText: {
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  secondaryChip: {
    minHeight: 26,
    paddingHorizontal: 10,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryChipText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
});
