import { Alert, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronRight,
  Dumbbell,
  Flame,
  Menu,
  Plus,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { ThemedText } from '@/components/ui/ThemedText';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useAuthGate } from '@/hooks/useAuthGate';
import { type MyPackSummary, useMyPacks } from '@/hooks/useMyPacks';
import { useAuthStore } from '@/store/authStore';

type PreviewPack = {
  id: string;
  name: string;
  category: string;
  progress: number;
  memberHint: string;
  accent: string;
  friendCount: number;
};

type PackRailCard = PreviewPack | MyPackSummary;

type ChallengeSpotlight = {
  id: string;
  name: string;
  description: string;
  progress: number;
  tone: 'gold' | 'red' | 'blue';
  icon: 'dumbbell' | 'sprint' | 'spark';
  badge: string;
};

const PREVIEW_PACKS: PreviewPack[] = [
  {
    id: 'preview-elite',
    name: '6AM ELITE SQUAD',
    category: 'Consistency Pack',
    progress: 0.8,
    memberHint: '2 friends inside',
    accent: COLORS.brand.gold,
    friendCount: 2,
  },
  {
    id: 'preview-ubc',
    name: 'UBC DEEP BURNERS',
    category: 'University Pack',
    progress: 0.4,
    memberHint: '1 friend inside',
    accent: COLORS.brand.blue,
    friendCount: 1,
  },
];

const ACTIVE_CHALLENGE_SPOTLIGHTS: ChallengeSpotlight[] = [
  {
    id: 'morning-grind',
    name: 'Morning Grind',
    description: 'Complete 30 mins before 8 AM',
    progress: 0.75,
    tone: 'gold',
    icon: 'dumbbell',
    badge: '3D streak',
  },
  {
    id: 'step-master',
    name: 'Step Master',
    description: '10,000 steps daily average',
    progress: 0.45,
    tone: 'red',
    icon: 'sprint',
    badge: 'Urgent',
  },
  {
    id: 'no-sugar',
    name: 'No Sugar · 30 Days',
    description: 'Build one strict streak with the pack',
    progress: 0.8,
    tone: 'blue',
    icon: 'spark',
    badge: 'Focused',
  },
];

const RECOMMENDED_CHALLENGES: ChallengeSpotlight[] = [
  {
    id: 'sprint-7',
    name: '7 Day Sprint',
    description: 'Short reset for anyone rebuilding momentum.',
    progress: 0.6,
    tone: 'gold',
    icon: 'spark',
    badge: 'Fast reset',
  },
  {
    id: 'grind-30',
    name: '30 Day Grind',
    description: 'Longer cadence for a serious consistency pack.',
    progress: 0.35,
    tone: 'blue',
    icon: 'dumbbell',
    badge: 'Popular',
  },
];

const CATEGORY_CHIPS = ['Consistency Pack', 'University Pack', '7 Day Sprint', '30 Day Grind'];

export default function ChallengesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { user, isGuest } = useAuthStore();
  const { ensureAuthenticated } = useAuthGate();
  const {
    packs,
    currentPackId,
    isLoading: packsLoading,
    isError: packsError,
    refetch: refetchPacks,
    setCurrentPack,
  } = useMyPacks();

  const avatarUrl = user?.user_metadata?.['avatar_url'];
  const userInitial = (user?.email ?? 'U').charAt(0).toUpperCase();

  function openQuickMenu() {
    Alert.alert('Challenges quick actions', 'Jump to a pack surface.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Home', onPress: () => router.push('/(tabs)') },
      { text: 'Hub', onPress: () => router.push('/(tabs)/hub') },
      { text: 'Profile', onPress: () => router.push('/(tabs)/me') },
    ]);
  }

  function handleCreatePress() {
    if (!ensureAuthenticated('/(tabs)/challenges')) return;
    Alert.alert(
      'Create pack',
      'The real 3-step pack creation flow lands in the next sprint task. The shell is live now so we can wire it cleanly.',
    );
  }

  function handleJoinPress() {
    if (!ensureAuthenticated('/(tabs)/challenges')) return;
    Alert.alert(
      'Join by code',
      'Invite-link and join-by-code support is the next connection point after this shell.',
    );
  }

  function handleOpenPack(packId: string) {
    setCurrentPack(packId);
    router.push('/(tabs)/hub');
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.appBar}>
        <View style={styles.appBarLeft}>
          <HapticPressable
            accessibilityLabel="Open quick menu"
            feedbackType="light"
            style={styles.menuBtn}
            onPress={openQuickMenu}
          >
            <Menu color={COLORS.brand.gold} size={24} strokeWidth={1.5} />
          </HapticPressable>
          <Text style={styles.wordmark}>FRAUD</Text>
        </View>
        <HapticPressable
          accessibilityLabel="Open profile"
          feedbackType="light"
          style={styles.avatarContainer}
          onPress={() => router.push('/(tabs)/me')}
        >
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Text style={styles.avatarInitial}>{userInitial}</Text>
            </View>
          )}
        </HapticPressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight + 92 }]}
        showsVerticalScrollIndicator={false}
      >
        <SectionHeading title="Your Packs" accentColor={COLORS.brand.gold} />

        {isGuest ? (
          <>
            <Text style={styles.helperCopy}>
              Preview the pack format now. Sign in when you want to create, join, and manage your
              real squads.
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.packRail}
            >
              {PREVIEW_PACKS.map((pack) => (
                <PreviewPackCard key={pack.id} pack={pack} />
              ))}
            </ScrollView>
            <View style={styles.previewCtas}>
              <HapticPressable
                style={styles.primaryAction}
                onPress={() => ensureAuthenticated('/(tabs)/challenges')}
              >
                <Text style={styles.primaryActionText}>Sign in to unlock full packs</Text>
              </HapticPressable>
              <HapticPressable
                style={styles.secondaryAction}
                onPress={() => ensureAuthenticated('/(tabs)/challenges')}
              >
                <Text style={styles.secondaryActionText}>Use a code after sign-in</Text>
              </HapticPressable>
            </View>
          </>
        ) : packsLoading ? (
          <View style={styles.loadingState}>
            <View style={styles.loadingRail}>
              {Array.from({ length: 2 }).map((_, index) => (
                <View key={index} style={styles.loadingCard} />
              ))}
            </View>
            <Text style={styles.loadingCopy}>Pulling your pack roster and recent activity...</Text>
          </View>
        ) : packsError ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyStateHeader}>
              <View style={[styles.emptyStateIcon, styles.errorStateIcon]}>
                <ShieldAlert color={COLORS.brand.red} size={22} strokeWidth={1.8} />
              </View>
              <View style={styles.emptyStateCopy}>
                <Text style={styles.emptyStateTitle}>Could not load packs</Text>
                <Text style={styles.emptyStateBody}>
                  The screen shell is live, but the pack roster request failed. Retry without losing
                  your place.
                </Text>
              </View>
            </View>
            <View style={styles.emptyStateButtons}>
              <HapticPressable style={styles.primaryAction} onPress={() => refetchPacks()}>
                <Text style={styles.primaryActionText}>Retry pack load</Text>
              </HapticPressable>
              <HapticPressable style={styles.secondaryAction} onPress={handleCreatePress}>
                <Text style={styles.secondaryActionText}>Create a pack instead</Text>
              </HapticPressable>
            </View>
          </View>
        ) : packs.length > 0 ? (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.packRail}
            >
              {packs.map((pack) => (
                <PreviewPackCard
                  key={pack.id}
                  pack={pack}
                  selected={pack.id === currentPackId}
                  onPress={() => handleOpenPack(pack.id)}
                />
              ))}
            </ScrollView>
            <View style={styles.authActionsRow}>
              <HapticPressable style={styles.inlineAction} onPress={handleJoinPress}>
                <Text style={styles.inlineActionText}>Join with code</Text>
              </HapticPressable>
              <HapticPressable style={styles.inlineAction} onPress={handleCreatePress}>
                <Text style={styles.inlineActionText}>New pack</Text>
              </HapticPressable>
            </View>
          </>
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyStateHeader}>
              <View style={styles.emptyStateIcon}>
                <Users color={COLORS.brand.gold} size={22} strokeWidth={1.8} />
              </View>
              <View style={styles.emptyStateCopy}>
                <Text style={styles.emptyStateTitle}>No packs yet</Text>
                <Text style={styles.emptyStateBody}>
                  Launch your first squad or join with an invite code to bring the pack surfaces to
                  life.
                </Text>
              </View>
            </View>
            <View style={styles.emptyStateButtons}>
              <HapticPressable style={styles.primaryAction} onPress={handleCreatePress}>
                <Text style={styles.primaryActionText}>Create a pack</Text>
              </HapticPressable>
              <HapticPressable style={styles.secondaryAction} onPress={handleJoinPress}>
                <Text style={styles.secondaryActionText}>Join with a code</Text>
              </HapticPressable>
            </View>
          </View>
        )}

        <SectionHeading title="Active Challenges" accentColor={COLORS.brand.red} />
        <View style={styles.chipRow}>
          {CATEGORY_CHIPS.map((chip) => (
            <View key={chip} style={styles.categoryChip}>
              <Text style={styles.categoryChipText}>{chip}</Text>
            </View>
          ))}
        </View>
        <View style={styles.challengeList}>
          {ACTIVE_CHALLENGE_SPOTLIGHTS.map((challenge) => (
            <ChallengeSpotlightCard key={challenge.id} item={challenge} />
          ))}
        </View>

        <SectionHeading title="Recommended For You" accentColor={COLORS.brand.goldLight} />
        <View style={styles.challengeList}>
          {RECOMMENDED_CHALLENGES.map((challenge) => (
            <ChallengeSpotlightCard key={challenge.id} item={challenge} recommended />
          ))}
        </View>
      </ScrollView>

      <HapticPressable
        style={[styles.createFab, { bottom: tabBarHeight + 18 }]}
        onPress={handleCreatePress}
      >
        <Plus color={COLORS.text.inverse} size={28} strokeWidth={2.3} />
      </HapticPressable>
    </View>
  );
}

function SectionHeading({ title, accentColor }: { title: string; accentColor: string }) {
  return (
    <View style={styles.sectionHeading}>
      <View style={[styles.sectionAccent, { backgroundColor: accentColor }]} />
      <ThemedText variant="h3" caps style={styles.sectionTitle}>
        {title}
      </ThemedText>
    </View>
  );
}

function getPackAccent(pack: PackRailCard) {
  if ('accent' in pack) return pack.accent;
  if (pack.atRiskCount > 0) return COLORS.brand.red;
  if (pack.categoryLabel === 'University Pack') return COLORS.brand.blue;
  return COLORS.brand.gold;
}

function PreviewPackCard({
  pack,
  selected = false,
  onPress,
}: {
  pack: PackRailCard;
  selected?: boolean;
  onPress?: () => void;
}) {
  const accent = getPackAccent(pack);
  const ringAngle = `${pack.progress * 360}deg`;
  const categoryLabel = 'categoryLabel' in pack ? pack.categoryLabel : pack.category;
  const metaChips =
    'memberRecordId' in pack
      ? [
          pack.role === 'admin' ? 'Admin' : 'Member',
          pack.activeNowCount > 0 ? `${pack.activeNowCount} active now` : null,
          pack.atRiskCount > 0 ? `${pack.atRiskCount} at risk` : null,
        ].filter(Boolean)
      : null;

  const cardContent = (
    <View style={[styles.packCard, selected && styles.packCardSelected]}>
      <View style={[styles.packTopGlow, { backgroundColor: accent }]} />
      <View style={styles.packCardHeader}>
        <View style={styles.packTitleBlock}>
          <Text style={styles.packName}>{pack.name}</Text>
          <Text style={styles.packCategory}>{categoryLabel}</Text>
        </View>
        <View style={styles.packProgressWrap}>
          <View style={styles.packProgressTrack}>
            <View
              style={[
                styles.packProgressFill,
                {
                  borderTopColor: accent,
                  borderRightColor: accent,
                  transform: [{ rotate: ringAngle }],
                },
              ]}
            />
          </View>
          <Text style={[styles.packProgressLabel, { color: accent }]}>
            {Math.round(pack.progress * 100)}%
          </Text>
        </View>
      </View>
      {'memberRecordId' in pack ? (
        <View style={styles.packCardDetails}>
          <Text style={styles.packCadence}>{pack.cadenceSummary}</Text>
          <Text style={styles.packLatestActivity}>{pack.latestActivityHint}</Text>
        </View>
      ) : null}
      <View style={styles.packMetaRow}>
        <View style={styles.memberAvatarStack}>
          {Array.from({ length: pack.friendCount }).map((_, index) => (
            <View
              key={index}
              style={[styles.memberAvatarBubble, index === 0 ? null : styles.memberAvatarOverlap]}
            />
          ))}
        </View>
        <Text style={styles.memberHint}>{pack.memberHint}</Text>
      </View>
      {metaChips?.length ? (
        <View style={styles.packStatusRow}>
          {metaChips.map((chip) => (
            <View key={chip} style={styles.packStatusChip}>
              <Text style={styles.packStatusChipText}>{chip}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );

  if (!onPress) return cardContent;

  return (
    <HapticPressable feedbackType="light" onPress={onPress}>
      {cardContent}
    </HapticPressable>
  );
}

function ChallengeSpotlightCard({
  item,
  recommended = false,
}: {
  item: ChallengeSpotlight;
  recommended?: boolean;
}) {
  const tone =
    item.tone === 'red'
      ? COLORS.brand.red
      : item.tone === 'blue'
        ? COLORS.brand.blue
        : COLORS.brand.gold;
  const Icon = item.icon === 'sprint' ? Flame : item.icon === 'spark' ? Sparkles : Dumbbell;

  return (
    <View style={[styles.challengeCard, recommended && styles.recommendedCard]}>
      <View style={[styles.challengeLeading, { borderLeftColor: tone }]}>
        <View style={styles.challengeIconWrap}>
          <Icon color={tone} size={24} strokeWidth={1.8} />
        </View>
        <View style={styles.challengeCopy}>
          <View style={styles.challengeTitleRow}>
            <Text style={styles.challengeTitle}>{item.name}</Text>
            <Text style={[styles.challengeBadge, { color: tone }]}>{item.badge}</Text>
          </View>
          <Text style={styles.challengeDescription}>{item.description}</Text>
          <View style={styles.challengeProgressTrack}>
            <View
              style={[
                styles.challengeProgressFill,
                { width: `${item.progress * 100}%`, backgroundColor: tone },
              ]}
            />
          </View>
        </View>
      </View>
      {recommended ? (
        <ChevronRight color={COLORS.text.muted} size={20} strokeWidth={1.6} />
      ) : (
        <ShieldAlert color={COLORS.text.muted} size={20} strokeWidth={1.6} />
      )}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.bg.primary,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.bg.secondary,
  },
  appBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  menuBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    color: COLORS.brand.gold,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -1,
    textShadowColor: COLORS.brand.goldGlow,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  avatarContainer: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    backgroundColor: COLORS.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  sectionAccent: {
    width: 6,
    height: 24,
    borderRadius: RADIUS.full,
  },
  sectionTitle: {
    letterSpacing: 2,
  },
  helperCopy: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
    marginBottom: SPACING.sm,
  },
  loadingState: {
    gap: SPACING.sm,
  },
  loadingRail: {
    flexDirection: 'row',
    gap: SPACING.lg,
  },
  loadingCard: {
    width: 280,
    height: 184,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    opacity: 0.55,
  },
  loadingCopy: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.small,
  },
  packRail: {
    gap: SPACING.lg,
    paddingRight: SPACING.lg,
    paddingBottom: SPACING.sm,
  },
  packCard: {
    width: 280,
    backgroundColor: COLORS.bg.secondary,
    borderRadius: RADIUS.card,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    overflow: 'hidden',
    gap: SPACING.md,
    position: 'relative',
  },
  packCardSelected: {
    borderColor: COLORS.border.highlight,
    shadowColor: COLORS.brand.gold,
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  packTopGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    opacity: 0.6,
  },
  packCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  packTitleBlock: {
    flex: 1,
    gap: 6,
  },
  packName: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    lineHeight: 22,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  packCategory: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  packProgressWrap: {
    width: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packProgressTrack: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 4,
    borderColor: COLORS.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packProgressFill: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 4,
    borderColor: COLORS.ui.transparent,
  },
  packProgressLabel: {
    position: 'absolute',
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
  },
  packCardDetails: {
    gap: 4,
  },
  packCadence: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
    lineHeight: 18,
  },
  packLatestActivity: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  packMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  memberAvatarStack: {
    flexDirection: 'row',
  },
  memberAvatarBubble: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.bg.primary,
    backgroundColor: COLORS.ui.overlayWhite15,
  },
  memberAvatarOverlap: {
    marginLeft: -8,
  },
  memberHint: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayGold20,
    overflow: 'hidden',
  },
  packStatusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  packStatusChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bg.elevated,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  packStatusChipText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  previewCtas: {
    gap: SPACING.sm,
  },
  primaryAction: {
    minHeight: 52,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  primaryActionText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  secondaryAction: {
    minHeight: 52,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  secondaryActionText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  emptyState: {
    backgroundColor: COLORS.bg.secondary,
    borderRadius: RADIUS.card,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    gap: SPACING.md,
  },
  emptyStateHeader: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  emptyStateIcon: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.ui.overlayGold20,
  },
  errorStateIcon: {
    backgroundColor: COLORS.brand.redGlow,
  },
  emptyStateCopy: {
    flex: 1,
    gap: 6,
  },
  emptyStateTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
  },
  emptyStateBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  emptyStateButtons: {
    gap: SPACING.sm,
  },
  authActionsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  inlineAction: {
    flex: 1,
    minHeight: 46,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineActionText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  categoryChipText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  challengeList: {
    gap: SPACING.sm,
  },
  challengeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.bg.secondary,
    borderRadius: RADIUS.card,
    padding: 16,
  },
  recommendedCard: {
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  challengeLeading: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    borderLeftWidth: 4,
    paddingLeft: SPACING.sm,
  },
  challengeIconWrap: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  challengeCopy: {
    flex: 1,
    gap: 6,
  },
  challengeTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  challengeTitle: {
    flex: 1,
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  challengeBadge: {
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  challengeDescription: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 18,
  },
  challengeProgressTrack: {
    width: '100%',
    height: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bg.elevated,
    overflow: 'hidden',
    marginTop: 2,
  },
  challengeProgressFill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  createFab: {
    position: 'absolute',
    right: SPACING.lg,
    width: 64,
    height: 64,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.brand.gold,
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
});
