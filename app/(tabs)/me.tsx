import { useMemo, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronRight,
  Gem,
  Globe2,
  Lock,
  LogOut,
  MailCheck,
  Medal,
  Menu,
  MoonStar,
  Shield,
  ShieldCheck,
  Sparkles,
} from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { ProfileHeroRing } from '@/components/me/ProfileHeroRing';
import { ActivePenaltyCard } from '@/components/penalties/ActivePenaltyCard';
import { PenaltyResolutionSheet } from '@/components/penalties/PenaltyResolutionSheet';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useAuthGate } from '@/hooks/useAuthGate';
import { useMyActivePenalty } from '@/hooks/useMyActivePenalty';
import { useMyCombatLog } from '@/hooks/useMyCombatLog';
import { useMyProfileSummary } from '@/hooks/useMyProfileSummary';
import { useProgressionRealtime } from '@/hooks/useProgressionRealtime';
import { formatFraudScore, getTierColor } from '@/lib/progression';
import { PROFILE_BADGE_SHELL } from '@/lib/profileBadges';
import { useAuthStore } from '@/store/authStore';

function formatRelativeTime(value: string | null) {
  if (!value) return 'Just now';

  const diffMs = Date.now() - new Date(value).getTime();
  const diffMinutes = Math.max(1, Math.round(diffMs / 60_000));
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.round(diffHours / 24);
  return `${diffDays}d ago`;
}

function BadgeIcon({
  icon,
  earned,
}: {
  icon: (typeof PROFILE_BADGE_SHELL)[number]['icon'];
  earned: boolean;
}) {
  const color = earned ? COLORS.brand.gold : COLORS.text.muted;
  const size = 28;

  switch (icon) {
    case 'diamond':
      return <Gem color={color} size={size} strokeWidth={2} />;
    case 'shield':
      return <Shield color={color} size={size} strokeWidth={2} />;
    case 'moon':
      return <MoonStar color={color} size={size} strokeWidth={2} />;
    case 'globe':
      return <Globe2 color={color} size={size} strokeWidth={2} />;
    case 'lock':
      return <Lock color={color} size={size} strokeWidth={2} />;
    case 'medal':
    default:
      return <Medal color={color} size={size} strokeWidth={2} />;
  }
}

export default function MeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { width } = useWindowDimensions();
  const { user, isGuest, signOut } = useAuthStore();
  const { ensureAuthenticated } = useAuthGate();
  const [penaltySheetVisible, setPenaltySheetVisible] = useState(false);
  const profileQuery = useMyProfileSummary();
  const combatLogQuery = useMyCombatLog();

  useProgressionRealtime(user?.id);

  const headerAvatarUrl =
    profileQuery.data?.avatarUrl ?? user?.user_metadata?.['avatar_url'] ?? null;
  const headerAvatarInitial =
    profileQuery.data?.displayName?.charAt(0).toUpperCase() ??
    (user?.email ?? 'U').charAt(0).toUpperCase();

  const isRefreshing = profileQuery.isRefetching || combatLogQuery.isRefetching;
  const refresh = () => {
    void Promise.all([profileQuery.refetch(), combatLogQuery.refetch()]);
  };

  async function handleSignOut() {
    try {
      await signOut();
      router.replace('/(auth)');
    } catch (error) {
      Alert.alert('Sign out failed', error instanceof Error ? error.message : 'Please try again.');
    }
  }

  function openQuickMenu() {
    Alert.alert('Quick actions', 'Jump between the main progression surfaces.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Home', onPress: () => router.push('/(tabs)') },
      { text: 'Challenges', onPress: () => router.push('/(tabs)/challenges') },
      { text: 'Ranks', onPress: () => router.push('/(tabs)/ranks') },
    ]);
  }

  const profile = profileQuery.data;
  const activePenaltyQuery = useMyActivePenalty(profile?.currentPack?.id ?? null);
  const tierColor = useMemo(() => getTierColor(profile?.tier), [profile?.tier]);
  const isCompact = width < 430;
  const shouldShowLoading =
    (profileQuery.isLoading && !profileQuery.data && !profileQuery.isError) ||
    (combatLogQuery.isLoading && !combatLogQuery.isError && !profileQuery.data);
  const combatLogItems = combatLogQuery.data;

  function renderBody() {
    if (profileQuery.isGuestLocked || isGuest) {
      return (
        <View style={styles.guestWrap}>
          <ProfileHeroRing
            progress={0}
            avatarUrl={null}
            initial="G"
            streakCount={0}
            subLabel="Profile preview"
          />
          <View style={styles.previewIdentity}>
            <Text style={styles.previewTitle}>Sign in to unlock your progression profile.</Text>
            <Text style={styles.previewBody}>
              Fraud score, wrapped, current pack cadence, and combat logs only unlock on a real
              account.
            </Text>
          </View>
          <HapticPressable
            style={styles.primaryCta}
            onPress={() => ensureAuthenticated('/(tabs)/me')}
          >
            <Text style={styles.primaryCtaText}>Create or sign in account</Text>
          </HapticPressable>
        </View>
      );
    }

    if (profileQuery.isError) {
      return (
        <View style={styles.stateCard}>
          <Text style={styles.stateEyebrow}>Profile sync failed</Text>
          <Text style={styles.stateTitle}>Your progression surface could not load right now.</Text>
          <Text style={styles.stateBody}>
            {profileQuery.error instanceof Error
              ? profileQuery.error.message
              : 'Pull to retry and warm the profile data again.'}
          </Text>
          <HapticPressable style={styles.stateAction} onPress={refresh}>
            <Text style={styles.stateActionText}>Retry profile sync</Text>
          </HapticPressable>
        </View>
      );
    }

    if (shouldShowLoading) {
      return (
        <View style={styles.loadingWrap}>
          <View style={styles.loadingHero} />
          <View style={styles.loadingCard} />
          <View style={styles.loadingCard} />
          <View style={styles.loadingWideCard} />
        </View>
      );
    }

    if (!profile) {
      return (
        <View style={styles.stateCard}>
          <Text style={styles.stateEyebrow}>Profile still syncing</Text>
          <Text style={styles.stateTitle}>
            Your account is live, but profile data is not ready yet.
          </Text>
          <Text style={styles.stateBody}>
            Pull to retry, or keep using the app while the progression surfaces finish warming in
            the background.
          </Text>
          <HapticPressable style={styles.stateAction} onPress={refresh}>
            <Text style={styles.stateActionText}>Refresh profile</Text>
          </HapticPressable>
        </View>
      );
    }

    return (
      <>
        <View style={styles.heroSection}>
          <ProfileHeroRing
            progress={profile.currentPack?.progress ?? 0}
            avatarUrl={profile.avatarUrl}
            initial={profile.displayName.charAt(0).toUpperCase()}
            streakCount={profile.currentPack?.currentStreak ?? 0}
            compact={isCompact}
            subLabel={
              profile.currentPack
                ? `${profile.currentPack.sessionsCompleted}/${profile.currentPack.sessionsRequired} sessions in cadence`
                : 'No active pack yet'
            }
          />

          <View style={styles.heroCopy}>
            <Text style={styles.heroName}>{profile.displayName.toUpperCase()}</Text>
            <Text style={styles.heroLevel}>
              LVL {profile.level} {profile.title.toUpperCase()}
            </Text>
            <View style={styles.heroMetaRow}>
              <View style={[styles.heroMetaChip, { borderColor: tierColor }]}>
                <Text style={[styles.heroMetaChipText, { color: tierColor }]}>
                  {profile.tier.toUpperCase()}
                </Text>
              </View>
              <View style={styles.heroMetaChip}>
                <Text style={styles.heroMetaChipTextMuted}>
                  {formatFraudScore(profile.fraudScore)} SCORE
                </Text>
              </View>
            </View>
            {profile.recentMovement ? (
              <Text style={styles.heroMovement}>
                {profile.recentMovement.label} ·{' '}
                {formatRelativeTime(profile.recentMovement.createdAt)}
              </Text>
            ) : null}
          </View>
        </View>

        <HapticPressable
          style={styles.wrappedButton}
          onPress={() => {
            Alert.alert(
              profile.wrapped.headline,
              profile.wrapped.hasWrapped
                ? 'The full wrapped player is not routed yet, but your recap data is already ready.'
                : 'Wrapped will unlock once enough real recap data is generated for this account.',
            );
          }}
        >
          <LinearGradient
            colors={[COLORS.brand.goldLight, COLORS.brand.gold]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.wrappedGradient}
          >
            <Sparkles color={COLORS.text.inverse} size={18} strokeWidth={2} />
            <View style={styles.wrappedCopy}>
              <Text style={styles.wrappedTitle}>{profile.wrapped.headline.toUpperCase()}</Text>
              <Text style={styles.wrappedBody}>{profile.wrapped.body}</Text>
            </View>
            <ChevronRight color={COLORS.text.inverse} size={18} strokeWidth={2} />
          </LinearGradient>
        </HapticPressable>

        <View style={styles.statGrid}>
          <View style={[styles.statCard, isCompact && styles.statCardStacked]}>
            <Text style={styles.statLabel}>Total Earned</Text>
            <Text style={styles.statValue}>{profile.totalEarnedLabel}</Text>
          </View>
          <View style={[styles.statCard, isCompact && styles.statCardStacked]}>
            <Text style={styles.statLabel}>Global Rank</Text>
            <Text style={styles.statValue}>{profile.globalRankLabel}</Text>
            <Text style={styles.statHint}>
              {profile.globalRankPercentileLabel ?? 'No snapshot yet'}
            </Text>
          </View>
          <View style={[styles.statCard, styles.statCardWide]}>
            <View>
              <Text style={styles.statLabel}>Current UBC Deep Blue Rank</Text>
              <Text style={styles.rankPanelTitle}>{profile.tier.toUpperCase()} OPERATIVE</Text>
              <Text style={styles.rankPanelBody}>
                {profile.currentPack
                  ? `${profile.currentPack.name} · ${profile.currentPack.cadenceSummary}`
                  : 'Join a pack to start building a live cadence ring.'}
              </Text>
            </View>
            <View style={[styles.rankPanelIconWrap, { borderColor: tierColor }]}>
              <Shield color={tierColor} size={22} strokeWidth={2} />
            </View>
          </View>
        </View>

        <View style={styles.packCard}>
          <Text style={styles.sectionLabel}>Current Pack</Text>
          {profile.currentPack ? (
            <>
              <Text style={styles.packTitle}>{profile.currentPack.name}</Text>
              <Text style={styles.packBody}>{profile.currentPack.cadenceSummary}</Text>
              <View style={styles.packMetaRow}>
                <Text style={styles.packMeta}>{profile.currentPack.role.toUpperCase()}</Text>
                <Text style={styles.packMeta}>{profile.currentPack.currentStreak} DAY STREAK</Text>
              </View>
            </>
          ) : (
            <Text style={styles.packBody}>
              No active pack yet. Join one from Challenges to light up cadence progress and
              hub-linked stats.
            </Text>
          )}
        </View>

        {activePenaltyQuery.data ? (
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionLabel}>Current consequence</Text>
              <Text style={styles.sectionHint}>Action required</Text>
            </View>
            <ActivePenaltyCard
              penalty={activePenaltyQuery.data}
              onPress={() => setPenaltySheetVisible(true)}
            />
          </View>
        ) : null}

        <View style={styles.sectionWrap}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionLabel}>Achievement Vault</Text>
            <Text style={styles.sectionHint}>Shell only</Text>
          </View>
          <View style={styles.badgeGrid}>
            {PROFILE_BADGE_SHELL.map((badge) => (
              <View
                key={badge.id}
                style={[
                  styles.badgeCard,
                  isCompact ? styles.badgeCardCompact : styles.badgeCardWide,
                  !badge.earned && styles.badgeCardLocked,
                ]}
              >
                <View style={[styles.badgeIconWrap, !badge.earned && styles.badgeIconWrapLocked]}>
                  <BadgeIcon icon={badge.icon} earned={badge.earned} />
                </View>
                <Text style={[styles.badgeLabel, !badge.earned && styles.badgeLabelLocked]}>
                  {badge.label.toUpperCase()}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.sectionWrap}>
          <Text style={styles.sectionLabel}>Combat Logs</Text>
          {combatLogQuery.isError ? (
            <View style={styles.emptyLogCard}>
              <Text style={styles.emptyLogTitle}>Combat logs unavailable</Text>
              <Text style={styles.emptyLogBody}>
                {combatLogQuery.error instanceof Error
                  ? combatLogQuery.error.message
                  : 'Progression history is temporarily unavailable. Pull to retry.'}
              </Text>
            </View>
          ) : combatLogItems.length === 0 ? (
            <View style={styles.emptyLogCard}>
              <Text style={styles.emptyLogTitle}>No combat logs yet</Text>
              <Text style={styles.emptyLogBody}>
                This profile is live, but no progression events have been recorded for this account
                yet.
              </Text>
            </View>
          ) : (
            combatLogItems.map((item) => (
              <View key={item.id} style={styles.logCard}>
                <View style={styles.logIconWrap}>
                  <Sparkles
                    color={item.isLevelUp ? COLORS.brand.gold : COLORS.text.secondary}
                    size={18}
                    strokeWidth={2}
                  />
                </View>
                <View style={styles.logCopy}>
                  <Text style={styles.logTitle}>{item.title}</Text>
                  <Text style={styles.logBody}>{item.subtitle}</Text>
                </View>
                <View style={styles.logMeta}>
                  <Text style={styles.logDelta}>+{item.xpDelta} XP</Text>
                  <Text style={styles.logTime}>{formatRelativeTime(item.createdAt)}</Text>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={styles.sectionWrap}>
          <Text style={styles.sectionLabel}>Account Essentials</Text>

          <HapticPressable
            style={styles.linkCard}
            onPress={() => router.push('/(tabs)/verify-email')}
          >
            <View style={styles.linkIcon}>
              <MailCheck color={COLORS.brand.gold} size={18} strokeWidth={2} />
            </View>
            <View style={styles.linkCopy}>
              <Text style={styles.linkTitle}>Verify your email</Text>
              <Text style={styles.linkBody}>
                Keep trust rewards and progression bonuses aligned to the same account.
              </Text>
            </View>
            <ChevronRight color={COLORS.text.muted} size={18} strokeWidth={2} />
          </HapticPressable>

          <HapticPressable style={styles.linkCard} onPress={() => router.push('/(tabs)/security')}>
            <View style={styles.linkIcon}>
              <ShieldCheck color={COLORS.brand.gold} size={18} strokeWidth={2} />
            </View>
            <View style={styles.linkCopy}>
              <Text style={styles.linkTitle}>Security</Text>
              <Text style={styles.linkBody}>
                Review change-protection defaults without leaving the progression surface.
              </Text>
            </View>
            <ChevronRight color={COLORS.text.muted} size={18} strokeWidth={2} />
          </HapticPressable>
        </View>

        <HapticPressable style={styles.signOutBtn} onPress={handleSignOut}>
          <LogOut color={COLORS.text.inverse} size={18} strokeWidth={2} />
          <Text style={styles.signOutText}>Sign out</Text>
        </HapticPressable>
      </>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.appBar}>
        <HapticPressable
          accessibilityLabel="Open quick menu"
          feedbackType="light"
          style={styles.menuBtn}
          onPress={openQuickMenu}
        >
          <Menu color={COLORS.brand.gold} size={24} strokeWidth={1.5} />
        </HapticPressable>
        <Text style={styles.wordmark}>FRAUD</Text>
        <View style={styles.headerAvatarWrap}>
          {headerAvatarUrl ? (
            <Image
              source={{ uri: headerAvatarUrl }}
              style={styles.headerAvatar}
              contentFit="cover"
            />
          ) : (
            <View style={[styles.headerAvatar, styles.headerAvatarFallback]}>
              <Text style={styles.headerAvatarInitial}>{headerAvatarInitial}</Text>
            </View>
          )}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + SPACING.xl }]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            tintColor={COLORS.brand.gold}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {renderBody()}
      </ScrollView>
      <PenaltyResolutionSheet
        visible={penaltySheetVisible}
        penalty={activePenaltyQuery.data ?? null}
        onClose={() => setPenaltySheetVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
  },
  appBar: {
    height: 64,
    paddingHorizontal: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.bg.secondary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.h1,
    fontWeight: '900',
    letterSpacing: -1,
  },
  headerAvatarWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: COLORS.brand.gold,
    overflow: 'hidden',
    backgroundColor: COLORS.bg.secondary,
  },
  headerAvatar: {
    width: '100%',
    height: '100%',
  },
  headerAvatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarInitial: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
  },
  scroll: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.lg,
    gap: SPACING.lg,
  },
  guestWrap: {
    gap: SPACING.lg,
    alignItems: 'center',
  },
  previewIdentity: {
    gap: SPACING.sm,
    alignItems: 'center',
  },
  previewTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
    textAlign: 'center',
  },
  previewBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.body,
    lineHeight: 24,
    textAlign: 'center',
  },
  primaryCta: {
    width: '100%',
    height: 54,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCtaText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
  },
  loadingWrap: {
    gap: SPACING.lg,
  },
  loadingHero: {
    height: 320,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
  },
  loadingCard: {
    height: 108,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
  },
  loadingWideCard: {
    height: 180,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
  },
  stateCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  stateEyebrow: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  stateTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
  },
  stateBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.body,
    lineHeight: 24,
  },
  stateAction: {
    marginTop: SPACING.sm,
    height: 48,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateActionText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
  },
  heroSection: {
    gap: SPACING.md,
  },
  heroCopy: {
    alignItems: 'center',
    gap: SPACING.xs,
  },
  heroName: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
    textAlign: 'center',
  },
  heroLevel: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  heroMetaChip: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  heroMetaChipText: {
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.3,
  },
  heroMetaChipTextMuted: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  heroMovement: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  wrappedButton: {
    borderRadius: RADIUS.card,
    overflow: 'hidden',
  },
  wrappedGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  wrappedCopy: {
    flex: 1,
    gap: 4,
  },
  wrappedTitle: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  wrappedBody: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
    opacity: 0.88,
    lineHeight: 18,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  statCard: {
    width: '48.5%',
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.md,
    gap: 6,
  },
  statCardWide: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statCardStacked: {
    width: '100%',
  },
  statLabel: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  statValue: {
    color: COLORS.text.primary,
    fontSize: 28,
    fontWeight: '900',
  },
  statHint: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
  },
  rankPanelTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    marginTop: 4,
  },
  rankPanelBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 18,
    marginTop: 4,
  },
  rankPanelIconWrap: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    backgroundColor: COLORS.brand.blue,
  },
  packCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  packTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
  },
  packBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.body,
    lineHeight: 24,
  },
  packMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  packMeta: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  sectionWrap: {
    gap: SPACING.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  sectionHint: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  badgeCard: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  badgeCardCompact: {
    width: '48%',
  },
  badgeCardWide: {
    width: '31%',
  },
  badgeCardLocked: {
    opacity: 0.45,
  },
  badgeIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeIconWrapLocked: {
    borderColor: COLORS.border.default,
    borderStyle: 'dashed',
  },
  badgeLabel: {
    color: COLORS.text.primary,
    fontSize: 10,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 0.4,
  },
  badgeLabelLocked: {
    color: COLORS.text.muted,
  },
  emptyLogCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  emptyLogTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
  },
  emptyLogBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  logCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.md,
  },
  logIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg.elevated,
  },
  logCopy: {
    flex: 1,
    gap: 4,
  },
  logTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  logBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 18,
  },
  logMeta: {
    alignItems: 'flex-end',
    gap: 2,
  },
  logDelta: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
  },
  logTime: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
  },
  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.md,
  },
  linkIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg.elevated,
  },
  linkCopy: {
    flex: 1,
    gap: 4,
  },
  linkTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '800',
  },
  linkBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 18,
  },
  signOutBtn: {
    height: 54,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  signOutText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
  },
});
