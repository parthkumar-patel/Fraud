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
import { useRouter } from 'expo-router';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Flame, Menu, Trophy } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useAuthGate } from '@/hooks/useAuthGate';
import {
  useRanksScreenData,
  type LeaderboardRow,
  type RanksScope,
} from '@/hooks/useRanksScreenData';
import { useProgressionRealtime } from '@/hooks/useProgressionRealtime';
import { formatFraudScore, getTierColor } from '@/lib/progression';
import { useAuthStore } from '@/store/authStore';

const PODIUM_ORDER = [1, 0, 2] as const;

function RankRow({ row, emphasize }: { row: LeaderboardRow; emphasize?: boolean }) {
  const tierColor = getTierColor(row.tier);

  return (
    <View style={[styles.rankRow, emphasize && styles.rankRowEmphasis]}>
      <View style={styles.rankIndexWrap}>
        {emphasize ? (
          <View style={styles.youTag}>
            <Text style={styles.youTagText}>YOU</Text>
          </View>
        ) : null}
        <Text style={[styles.rankIndex, emphasize && styles.rankIndexEmphasis]}>
          {String(row.rank).padStart(2, '0')}
        </Text>
      </View>

      <View style={[styles.rankAvatarShell, emphasize && styles.rankAvatarShellEmphasis]}>
        {row.avatarUrl ? (
          <Image source={{ uri: row.avatarUrl }} style={styles.rankAvatar} contentFit="cover" />
        ) : (
          <View style={[styles.rankAvatar, styles.rankAvatarFallback]}>
            <Text style={styles.rankAvatarInitial}>{row.displayName.charAt(0).toUpperCase()}</Text>
          </View>
        )}
      </View>

      <View style={styles.rankMain}>
        <View style={styles.rankNameRow}>
          <Text style={styles.rankName}>{row.displayName.toUpperCase()}</Text>
          <View style={[styles.rankTierChip, { borderColor: tierColor }]}>
            <Text style={[styles.rankTierText, { color: tierColor }]}>
              {(row.nickname || row.title).toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.rankMetaRow}>
          <Flame
            color={row.currentStreak > 0 ? COLORS.brand.red : COLORS.text.muted}
            size={14}
            strokeWidth={2}
            fill={row.currentStreak > 0 ? COLORS.brand.red : 'transparent'}
          />
          <Text style={[styles.rankMetaText, row.currentStreak > 0 && styles.rankMetaTextHot]}>
            {row.currentStreak} DAY STREAK
          </Text>
          <Text style={styles.rankMetaDot}>•</Text>
          <Text style={styles.rankMetaText}>{row.sessionsCompleted} SESSIONS</Text>
        </View>
      </View>

      <View style={styles.rankScoreWrap}>
        <Text style={[styles.rankScore, emphasize && styles.rankScoreEmphasis]}>
          {formatFraudScore(row.fraudScore)}
        </Text>
        <Text style={styles.rankScoreLabel}>FRAUD SCORE</Text>
      </View>
    </View>
  );
}

function PodiumColumn({ row, place }: { row: LeaderboardRow; place: 1 | 2 | 3 }) {
  const heights = { 1: 140, 2: 102, 3: 82 } as const;
  const avatarSize = { 1: 84, 2: 68, 3: 60 } as const;
  const borderColor =
    place === 1 ? COLORS.brand.gold : place === 2 ? COLORS.tier.silver : COLORS.tier.bronze;

  return (
    <View style={[styles.podiumColumn, place === 1 && styles.podiumColumnCenter]}>
      <View
        style={[
          styles.podiumAvatarShell,
          {
            borderColor,
            width: avatarSize[place],
            height: avatarSize[place],
            borderRadius: avatarSize[place] / 2,
          },
        ]}
      >
        {row.avatarUrl ? (
          <Image source={{ uri: row.avatarUrl }} style={styles.podiumAvatar} contentFit="cover" />
        ) : (
          <View style={[styles.podiumAvatar, styles.rankAvatarFallback]}>
            <Text style={styles.rankAvatarInitial}>{row.displayName.charAt(0).toUpperCase()}</Text>
          </View>
        )}
        <View style={[styles.placeBadge, { backgroundColor: borderColor }]}>
          <Text style={styles.placeBadgeText}>{place}</Text>
        </View>
      </View>

      <View
        style={[
          styles.podiumBlock,
          { height: heights[place] },
          place === 1 && styles.podiumBlockFirst,
        ]}
      >
        <Text style={[styles.podiumName, place === 1 && styles.podiumNameFirst]} numberOfLines={1}>
          {row.displayName.toUpperCase()}
        </Text>
        <Text style={[styles.podiumHandle, place === 1 && styles.podiumHandleFirst]}>
          @{row.username.toUpperCase()}
        </Text>
        <Text style={[styles.podiumScore, place === 1 && styles.podiumScoreFirst]}>
          {formatFraudScore(row.fraudScore)}
        </Text>
        <Text style={[styles.podiumSupport, place === 1 && styles.podiumSupportFirst]}>
          {row.sessionsCompleted} sessions · {row.currentStreak} day streak
        </Text>
      </View>
    </View>
  );
}

function SoloChampionCard({ row }: { row: LeaderboardRow }) {
  return (
    <View style={styles.soloChampionCard}>
      <Text style={styles.soloChampionEyebrow}>Pacesetter</Text>
      <View style={styles.soloChampionMain}>
        <View style={styles.soloChampionAvatarShell}>
          {row.avatarUrl ? (
            <Image
              source={{ uri: row.avatarUrl }}
              style={styles.soloChampionAvatar}
              contentFit="cover"
            />
          ) : (
            <View style={[styles.soloChampionAvatar, styles.rankAvatarFallback]}>
              <Text style={styles.rankAvatarInitial}>
                {row.displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.soloChampionPlaceBadge}>
            <Text style={styles.placeBadgeText}>1</Text>
          </View>
        </View>

        <View style={styles.soloChampionCopy}>
          <Text style={styles.soloChampionName}>{row.displayName.toUpperCase()}</Text>
          <Text style={styles.soloChampionHandle}>@{row.username.toUpperCase()}</Text>
          <View style={styles.soloChampionStats}>
            <View style={styles.soloChampionPill}>
              <Text style={styles.soloChampionPillText}>
                {formatFraudScore(row.fraudScore)} score
              </Text>
            </View>
            <View style={styles.soloChampionPill}>
              <Text style={styles.soloChampionPillText}>{row.sessionsCompleted} sessions</Text>
            </View>
            <View style={styles.soloChampionPill}>
              <Text style={styles.soloChampionPillText}>{row.currentStreak} day streak</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

function GuestLockedShell({ onUnlock }: { onUnlock: () => void }) {
  return (
    <View style={styles.lockedWrap}>
      <View style={styles.segmentWrap}>
        <View style={[styles.segmentButton, styles.segmentButtonActive]}>
          <Text style={styles.segmentButtonActiveText}>MY PACK</Text>
        </View>
        <View style={styles.segmentButton}>
          <Text style={styles.segmentButtonInactiveText}>UBC-WIDE</Text>
        </View>
      </View>

      <View style={styles.lockedCard}>
        <Text style={styles.lockedEyebrow}>Ranks preview</Text>
        <Text style={styles.lockedTitle}>
          Sign in to see where your pack and profile actually land.
        </Text>
        <Text style={styles.lockedBody}>
          The podium, current-user card, and live standings unlock once this device is attached to a
          real account.
        </Text>
        <HapticPressable style={styles.primaryCta} onPress={onUnlock}>
          <Text style={styles.primaryCtaText}>Sign in to unlock Ranks</Text>
        </HapticPressable>
      </View>

      <View style={styles.lockedStandings}>
        {[0, 1, 2].map((index) => (
          <View key={`locked-${index}`} style={styles.lockedRow} />
        ))}
      </View>
    </View>
  );
}

export default function RanksScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { width } = useWindowDimensions();
  const { user, isGuest } = useAuthStore();
  const { ensureAuthenticated } = useAuthGate();
  const [scope, setScope] = useState<RanksScope>('my_pack');
  const ranksQuery = useRanksScreenData(scope);

  useProgressionRealtime(user?.id);

  const avatarUrl =
    ranksQuery.data.currentUserRow?.avatarUrl ?? user?.user_metadata?.['avatar_url'] ?? null;
  const avatarInitial =
    ranksQuery.data.currentUserRow?.displayName?.charAt(0).toUpperCase() ??
    (user?.email ?? 'U').charAt(0).toUpperCase();

  const podiumRows = useMemo(
    () =>
      PODIUM_ORDER.map((index) => ranksQuery.data.podiumRows[index]).filter(
        Boolean,
      ) as LeaderboardRow[],
    [ranksQuery.data.podiumRows],
  );
  const isCompact = width < 430;

  function openQuickMenu() {
    Alert.alert('Quick actions', 'Jump between the main progression surfaces.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Home', onPress: () => router.push('/(tabs)') },
      { text: 'Hub', onPress: () => router.push('/(tabs)/hub') },
      { text: 'Profile', onPress: () => router.push('/(tabs)/me') },
    ]);
  }

  function renderBody() {
    if (ranksQuery.isGuestLocked || isGuest) {
      return <GuestLockedShell onUnlock={() => ensureAuthenticated('/(tabs)/ranks')} />;
    }

    if (ranksQuery.isLoading) {
      return (
        <View style={styles.loadingWrap}>
          <View style={styles.segmentWrap}>
            <View style={[styles.segmentButton, styles.segmentButtonActive]}>
              <Text style={styles.segmentButtonActiveText}>
                {scope === 'my_pack' ? 'MY PACK' : 'UBC-WIDE'}
              </Text>
            </View>
            <View style={styles.segmentButton}>
              <Text style={styles.segmentButtonInactiveText}>
                {scope === 'my_pack' ? 'UBC-WIDE' : 'MY PACK'}
              </Text>
            </View>
          </View>
          <View style={styles.placeholderHero} />
          <View style={styles.placeholderCard} />
          <View style={styles.placeholderCard} />
        </View>
      );
    }

    if (ranksQuery.isError) {
      return (
        <View style={styles.stateCard}>
          <Text style={styles.stateEyebrow}>Rank sync failed</Text>
          <Text style={styles.stateTitle}>The leaderboard snapshot could not load right now.</Text>
          <Text style={styles.stateBody}>
            {ranksQuery.error instanceof Error
              ? ranksQuery.error.message
              : 'Retry to warm the progression queries again.'}
          </Text>
          <HapticPressable
            accessibilityLabel="Retry loading ranks"
            style={styles.secondaryCta}
            onPress={() => {
              void ranksQuery.refetch();
            }}
          >
            <Text style={styles.secondaryCtaText}>Retry</Text>
          </HapticPressable>
        </View>
      );
    }

    if (ranksQuery.isPackUnavailable) {
      return (
        <>
          <ScopeSwitch scope={scope} onChange={setScope} />
          <View style={styles.stateCard}>
            <Text style={styles.stateEyebrow}>No active pack</Text>
            <Text style={styles.stateTitle}>
              Join or create a pack before you compare pack standings.
            </Text>
            <Text style={styles.stateBody}>
              UBC-wide still works, but My Pack needs a real current pack from Challenges first.
            </Text>
            <HapticPressable
              style={styles.secondaryCta}
              onPress={() => router.push('/(tabs)/challenges')}
            >
              <Text style={styles.secondaryCtaText}>Open Challenges</Text>
            </HapticPressable>
          </View>
        </>
      );
    }

    if (ranksQuery.data.rows.length === 0) {
      return (
        <>
          <ScopeSwitch scope={scope} onChange={setScope} />
          <View style={styles.stateCard}>
            <Text style={styles.stateEyebrow}>Leaderboard warming up</Text>
            <Text style={styles.stateTitle}>
              This ranking surface is live, but no standings are populated yet.
            </Text>
            <Text style={styles.stateBody}>
              Keep logging verified sessions and the first standings will fill in without any fake
              competitors.
            </Text>
          </View>
        </>
      );
    }

    return (
      <>
        <ScopeSwitch scope={scope} onChange={setScope} />

        <View style={styles.scopeMetaCard}>
          <View style={styles.scopeMetaCopy}>
            <Text style={styles.scopeMetaEyebrow}>
              {scope === 'my_pack' ? 'Pack standings' : 'UBC-wide all time'}
            </Text>
            <Text style={styles.scopeMetaTitle}>
              {scope === 'my_pack'
                ? (ranksQuery.data.packName ?? 'Current pack')
                : 'University leaderboard'}
            </Text>
            <Text style={styles.scopeMetaBody}>
              {scope === 'my_pack'
                ? `${ranksQuery.data.totalCount} member${ranksQuery.data.totalCount === 1 ? '' : 's'} in the live pack board.`
                : `${ranksQuery.data.totalCount} athletes tracked in the all-time leaderboard.`}
            </Text>
          </View>
          <View style={styles.scopeMetaBadge}>
            <Trophy color={COLORS.brand.gold} size={16} strokeWidth={2} />
            <Text style={styles.scopeMetaBadgeText}>{ranksQuery.data.totalCount}</Text>
            <Text style={styles.scopeMetaBadgeLabel}>live</Text>
          </View>
        </View>

        {podiumRows.length === 1 && podiumRows[0] ? (
          <SoloChampionCard row={podiumRows[0]} />
        ) : (
          <View style={[styles.podiumWrap, isCompact && styles.podiumWrapCompact]}>
            {podiumRows.map((row) => (
              <PodiumColumn key={row.userId} row={row} place={row.rank as 1 | 2 | 3} />
            ))}
          </View>
        )}

        {ranksQuery.data.currentUserRow ? (
          <View style={styles.spotlightWrap}>
            <Text style={styles.sectionLabel}>Your Position</Text>
            <RankRow row={ranksQuery.data.currentUserRow} emphasize />
          </View>
        ) : null}

        <View style={styles.sectionWrap}>
          <Text style={styles.sectionLabel}>Current Standings</Text>
          {ranksQuery.data.visibleRows.map((row) => (
            <RankRow key={row.userId} row={row} emphasize={row.isCurrentUser} />
          ))}
          {ranksQuery.data.currentUserOutsideVisibleRows && ranksQuery.data.currentUserRow ? (
            <View style={styles.standaloneWrap}>
              <RankRow row={ranksQuery.data.currentUserRow} emphasize />
            </View>
          ) : null}
        </View>
      </>
    );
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
            <Image source={{ uri: avatarUrl }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.avatarInitial}>{avatarInitial}</Text>
            </View>
          )}
        </HapticPressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + SPACING.xl }]}
        refreshControl={
          <RefreshControl
            refreshing={ranksQuery.isRefetching}
            onRefresh={() => {
              void ranksQuery.refetch();
            }}
            tintColor={COLORS.brand.gold}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {renderBody()}
      </ScrollView>
    </View>
  );
}

function ScopeSwitch({
  scope,
  onChange,
}: {
  scope: RanksScope;
  onChange: (scope: RanksScope) => void;
}) {
  return (
    <View style={styles.segmentWrap}>
      <HapticPressable
        style={[styles.segmentButton, scope === 'my_pack' && styles.segmentButtonActive]}
        onPress={() => onChange('my_pack')}
      >
        <Text
          style={
            scope === 'my_pack' ? styles.segmentButtonActiveText : styles.segmentButtonInactiveText
          }
        >
          MY PACK
        </Text>
      </HapticPressable>
      <HapticPressable
        style={[styles.segmentButton, scope === 'ubc_wide' && styles.segmentButtonActive]}
        onPress={() => onChange('ubc_wide')}
      >
        <Text
          style={
            scope === 'ubc_wide' ? styles.segmentButtonActiveText : styles.segmentButtonInactiveText
          }
        >
          UBC-WIDE
        </Text>
      </HapticPressable>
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
  appBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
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
  avatarContainer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: COLORS.brand.gold,
    overflow: 'hidden',
    backgroundColor: COLORS.bg.secondary,
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
  },
  scroll: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 860,
    alignSelf: 'center',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.lg,
    gap: SPACING.lg,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.bg.secondary,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    padding: 4,
    gap: 4,
  },
  segmentButton: {
    flex: 1,
    height: 42,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentButtonActive: {
    backgroundColor: COLORS.brand.blue,
  },
  segmentButtonActiveText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    letterSpacing: 1.8,
  },
  segmentButtonInactiveText: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    letterSpacing: 1.8,
  },
  scopeMetaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.md,
  },
  scopeMetaCopy: {
    flex: 1,
    gap: 4,
    paddingRight: SPACING.md,
  },
  scopeMetaEyebrow: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  scopeMetaTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
  },
  scopeMetaBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 18,
  },
  scopeMetaBadge: {
    minWidth: 46,
    height: 54,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.ui.overlayGold20,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  scopeMetaBadgeText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
  },
  scopeMetaBadgeLabel: {
    color: COLORS.text.secondary,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  podiumWrap: {
    minHeight: 214,
    width: '100%',
    maxWidth: 620,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: SPACING.xs,
  },
  podiumWrapCompact: {
    minHeight: 198,
  },
  podiumColumn: {
    width: '31%',
    maxWidth: 180,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  podiumColumnCenter: {
    paddingBottom: SPACING.sm,
  },
  podiumAvatarShell: {
    marginBottom: SPACING.sm,
    borderWidth: 3,
    overflow: 'hidden',
    backgroundColor: COLORS.bg.secondary,
  },
  podiumAvatar: {
    width: '100%',
    height: '100%',
  },
  placeBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeBadgeText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  podiumBlock: {
    width: '100%',
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xs,
    gap: 4,
  },
  podiumBlockFirst: {
    backgroundColor: COLORS.brand.blue,
    borderColor: COLORS.border.highlight,
  },
  podiumName: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textAlign: 'center',
  },
  podiumNameFirst: {
    color: COLORS.text.primary,
  },
  podiumHandle: {
    color: COLORS.text.muted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  podiumHandleFirst: {
    color: COLORS.brand.gold,
  },
  podiumScore: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
  },
  podiumScoreFirst: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.h2,
  },
  podiumSupport: {
    color: COLORS.text.secondary,
    fontSize: 9,
    fontWeight: '800',
    textAlign: 'center',
  },
  podiumSupportFirst: {
    color: COLORS.text.secondary,
  },
  soloChampionCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  soloChampionEyebrow: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  soloChampionMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  soloChampionAvatarShell: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: COLORS.brand.gold,
    overflow: 'hidden',
    backgroundColor: COLORS.brand.blue,
  },
  soloChampionAvatar: {
    width: '100%',
    height: '100%',
  },
  soloChampionPlaceBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.brand.gold,
  },
  soloChampionCopy: {
    flex: 1,
    gap: 4,
  },
  soloChampionName: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
  },
  soloChampionHandle: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  soloChampionStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
  soloChampionPill: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  soloChampionPillText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  spotlightWrap: {
    gap: SPACING.sm,
  },
  sectionWrap: {
    gap: SPACING.sm,
  },
  sectionLabel: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
    paddingHorizontal: 2,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.ui.transparent,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.md,
  },
  rankRowEmphasis: {
    backgroundColor: COLORS.ui.overlayBlue40,
    borderColor: COLORS.border.highlight,
  },
  rankIndexWrap: {
    width: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankIndex: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  rankIndexEmphasis: {
    color: COLORS.brand.gold,
  },
  youTag: {
    marginBottom: 4,
    borderRadius: 6,
    backgroundColor: COLORS.brand.gold,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  youTagText: {
    color: COLORS.text.inverse,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  rankAvatarShell: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.bg.elevated,
  },
  rankAvatarShellEmphasis: {
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayGold20,
  },
  rankAvatar: {
    width: '100%',
    height: '100%',
  },
  rankAvatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankAvatarInitial: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
  },
  rankMain: {
    flex: 1,
    gap: 6,
  },
  rankNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  rankName: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  rankTierChip: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  rankTierText: {
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  rankMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rankMetaText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  rankMetaTextHot: {
    color: COLORS.brand.red,
  },
  rankMetaDot: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
  },
  rankScoreWrap: {
    alignItems: 'flex-end',
    minWidth: 68,
  },
  rankScore: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  rankScoreEmphasis: {
    color: COLORS.brand.gold,
  },
  rankScoreLabel: {
    color: COLORS.text.secondary,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 2,
  },
  standaloneWrap: {
    marginTop: SPACING.sm,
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
  secondaryCta: {
    alignSelf: 'flex-start',
    marginTop: SPACING.sm,
    height: 44,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryCtaText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  loadingWrap: {
    gap: SPACING.lg,
  },
  placeholderHero: {
    height: 240,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  placeholderCard: {
    height: 92,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  lockedWrap: {
    gap: SPACING.lg,
  },
  lockedCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  lockedEyebrow: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  lockedTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
    lineHeight: 30,
  },
  lockedBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.body,
    lineHeight: 24,
  },
  primaryCta: {
    marginTop: SPACING.sm,
    height: 52,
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
  lockedStandings: {
    gap: SPACING.sm,
  },
  lockedRow: {
    height: 80,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
});
