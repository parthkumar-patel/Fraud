import { useMemo, useState } from 'react';
import { Alert, ScrollView, View, Text, StyleSheet, RefreshControl, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Menu } from 'lucide-react-native';
import { useGeofence } from '@/hooks/useGeofence';
import { useDashboard } from '@/hooks/useDashboard';
import { useChallengeMember } from '@/hooks/useChallengeMember';
import { useProofFeed } from '@/hooks/useProofFeed';
import { useActiveSessions } from '@/hooks/useActiveSessions';
import { useAuthStore } from '@/store/authStore';
import { useProofStore } from '@/store/proofStore';
import { ProgressRing } from '@/components/dashboard/ProgressRing';
import { HeatMapCard } from '@/components/dashboard/HeatMapCard';
import { WallOfGloryShame } from '@/components/dashboard/WallOfGloryShame';
import { ProofFeedCard } from '@/components/dashboard/ProofFeedCard';
import { ProofCTABar } from '@/components/dashboard/ProofCTABar';
import { GeofenceEntryBanner } from '@/components/geofence/GeofenceEntryBanner';
import { ActivePenaltyCard } from '@/components/penalties/ActivePenaltyCard';
import { PenaltyResolutionSheet } from '@/components/penalties/PenaltyResolutionSheet';
import { ThemedText } from '@/components/ui/ThemedText';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/constants/tokens';
import { useAuthGate } from '@/hooks/useAuthGate';
import { useMyActivePenalty } from '@/hooks/useMyActivePenalty';
import type { ProofFeedItem } from '@/hooks/useProofFeed';
import { useMyPacks } from '@/hooks/useMyPacks';
import { normalizeGeofencePolygon } from '@/lib/geofence';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { user, isGuest } = useAuthStore();
  const activeSessionChallengeId = useProofStore((state) => state.activeSessionChallengeId);
  const isInsideGeofence = useProofStore((state) => state.isInsideGeofence);
  const workoutLogs = useProofStore((state) => state.workoutLogs);
  const removeWorkoutLog = useProofStore((state) => state.removeWorkoutLog);
  const updateWorkoutLogCaption = useProofStore((state) => state.updateWorkoutLogCaption);
  const { ensureAuthenticated } = useAuthGate();
  const {
    packs,
    currentPack,
    isLoading: isPacksLoading,
    isError: isPacksError,
    refetch: refetchPacks,
  } = useMyPacks();
  const [penaltySheetVisible, setPenaltySheetVisible] = useState(false);

  const sessionPackId = activeSessionChallengeId;
  const homePack = isGuest
    ? null
    : (packs.find((pack) => pack.id === sessionPackId) ?? currentPack ?? null);

  const activeChallenge = useMemo(
    () =>
      homePack
        ? {
            id: homePack.id,
            name: homePack.geofence_name ?? homePack.name,
            geofence_polygon: normalizeGeofencePolygon(homePack.geofence_polygon),
            min_session_minutes: homePack.min_session_minutes,
          }
        : null,
    [homePack],
  );

  const activeChallengeId = activeChallenge?.id ?? null;
  const activePenaltyQuery = useMyActivePenalty(homePack?.id ?? null);

  useGeofence(isGuest ? null : activeChallenge);

  // Data queries
  const {
    data: dashData,
    isLoading: dashLoading,
    isError: dashError,
    error: dashErrorObj,
    refetch,
  } = useDashboard(activeChallengeId);
  const { data: memberData } = useChallengeMember(activeChallengeId);
  const { data: proofFeed = [] } = useProofFeed(activeChallengeId);
  const { data: activeSessions = [] } = useActiveSessions(activeChallengeId);

  const sessionsCompleted = memberData?.sessions_completed ?? 0;
  const sessionsTotal = Math.max(homePack?.sessions_per_week ?? 4, 1);
  const fraudCount = memberData?.fraud_status && memberData.fraud_status !== 'clean' ? 1 : 0;

  const avatarUrl = user?.user_metadata?.['avatar_url'];
  const syncedSubmissionIds = new Set(
    proofFeed.map((item) => item.id).filter((id): id is string => typeof id === 'string'),
  );
  const localFeedItems: ProofFeedItem[] = workoutLogs
    .filter(
      (log) =>
        log.challengeId === activeChallengeId &&
        (!log.submissionId || !syncedSubmissionIds.has(log.submissionId)),
    )
    .map((log) => {
      const photos = log.photos.length > 0 ? log.photos : [];
      const firstUri = photos[0]?.uri ?? null;
      return {
        id: `local-${log.id}`,
        challenge_id: activeChallengeId ?? '',
        user_id: user?.id ?? 'local-user',
        member_id: null,
        status: 'approved' as const,
        session_date: log.endedAt.slice(0, 10),
        media_duration_sec: log.durationMinutes * 60,
        media_url: firstUri,
        media_thumbnail_url: firstUri,
        media_type: 'photo',
        created_at: log.endedAt,
        caption: log.caption ?? null,
        localPhotos: photos.length > 0 ? photos : null,
        localLogId: log.id,
        isLocal: true,
        users: {
          id: user?.id ?? 'local-user',
          username: user?.user_metadata?.['username'] ?? user?.email ?? 'You',
          display_name: user?.user_metadata?.['display_name'] ?? 'You',
          avatar_url: avatarUrl ?? null,
        },
      };
    });
  const combinedFeed: ProofFeedItem[] = [...localFeedItems, ...proofFeed]
    .sort((a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime())
    .filter((item, index, arr) => arr.findIndex((x) => x.id === item.id) === index);

  function openQuickMenu() {
    Alert.alert('Quick actions', 'Jump to a key surface.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Profile', onPress: () => router.push('/(tabs)/me') },
      { text: 'Challenges', onPress: () => router.push('/(tabs)/challenges') },
      { text: 'Hub', onPress: () => router.push('/(tabs)/hub') },
    ]);
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Geofence entry banner (absolute, slides from top) */}
      <GeofenceEntryBanner
        challengeName={activeChallenge?.name ?? 'your pack'}
        visible={isInsideGeofence}
        onDismiss={() => {}}
      />

      {/* App Bar */}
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
        <View style={styles.appBarRight}>
          <HapticPressable
            accessibilityLabel="Open ranks"
            feedbackType="light"
            style={styles.streakChip}
            onPress={() => router.push('/(tabs)/ranks')}
          >
            <Text style={styles.streakEmoji}>🔥</Text>
            <Text style={styles.streakCount}>
              {memberData?.current_streak ?? homePack?.currentStreak ?? 0}
            </Text>
          </HapticPressable>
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
                <Text style={styles.avatarInitial}>
                  {(user?.email ?? 'U').charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
          </HapticPressable>
        </View>
      </View>

      {isGuest ? (
        <View style={styles.guestBanner}>
          <ThemedText variant="micro" color={COLORS.brand.gold} caps>
            Guest preview mode
          </ThemedText>
          <ThemedText variant="small" color={COLORS.text.secondary}>
            Browse dashboards now. Sign in when you want to post proof, join challenges, or
            personalize profile.
          </ThemedText>
          <HapticPressable
            accessibilityLabel="Sign in to unlock full access"
            style={styles.guestBannerBtn}
            onPress={() => ensureAuthenticated('/(tabs)/challenges')}
          >
            <Text style={styles.guestBannerBtnText}>Sign in to unlock full access</Text>
          </HapticPressable>
        </View>
      ) : null}

      {/* Scrollable body */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight + 8 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={dashLoading || isPacksLoading}
            onRefresh={() => {
              void refetch();
              void refetchPacks();
            }}
            tintColor={COLORS.brand.gold}
          />
        }
      >
        {isGuest ? (
          <View style={styles.noPackCard}>
            <ThemedText variant="small" caps style={styles.noPackEyebrow}>
              Guest preview
            </ThemedText>
            <ThemedText variant="h3" style={styles.noPackTitle}>
              Sign in to see your real pack ring, feed, and session count.
            </ThemedText>
            <ThemedText variant="small" color={COLORS.text.secondary} style={styles.noPackBody}>
              Home stays empty until you have an account. That keeps placeholder weeks and fake
              streaks off the dashboard.
            </ThemedText>
          </View>
        ) : isPacksLoading ? (
          <View style={styles.noPackCard}>
            <ThemedText variant="small" caps style={styles.noPackEyebrow}>
              Loading pack
            </ThemedText>
            <ThemedText variant="h3" style={styles.noPackTitle}>
              Pulling your current challenge.
            </ThemedText>
            <ThemedText variant="small" color={COLORS.text.secondary} style={styles.noPackBody}>
              Ring, heat map, and feed stay hidden until the pack query finishes.
            </ThemedText>
          </View>
        ) : isPacksError ? (
          <View style={styles.noPackCard}>
            <ThemedText variant="small" caps style={styles.noPackEyebrow}>
              Pack sync failed
            </ThemedText>
            <ThemedText variant="h3" style={styles.noPackTitle}>
              Home could not load your current pack.
            </ThemedText>
            <HapticPressable
              accessibilityLabel="Retry loading packs"
              style={styles.noPackPrimary}
              onPress={() => {
                void refetchPacks();
              }}
            >
              <Text style={styles.noPackPrimaryText}>Retry</Text>
            </HapticPressable>
          </View>
        ) : !homePack ? (
          <View style={styles.noPackState}>
            {activePenaltyQuery.data ? (
              <ActivePenaltyCard
                penalty={activePenaltyQuery.data}
                onPress={() => setPenaltySheetVisible(true)}
              />
            ) : null}
            <View style={styles.noPackCard}>
              <ThemedText variant="small" caps style={styles.noPackEyebrow}>
                No active pack
              </ThemedText>
              <ThemedText variant="h3" style={styles.noPackTitle}>
                Create or join a pack before you start logging proof.
              </ThemedText>
              <ThemedText variant="small" color={COLORS.text.secondary} style={styles.noPackBody}>
                Home now follows your real current pack. Once you join one, the ring, heat map,
                chat, and proof feed will all point at the same shared challenge.
              </ThemedText>
              <View style={styles.noPackActions}>
                <HapticPressable
                  accessibilityLabel="Create a pack"
                  style={styles.noPackPrimary}
                  onPress={() => router.push('/(tabs)/challenges/create/step1')}
                >
                  <Text style={styles.noPackPrimaryText}>Create a pack</Text>
                </HapticPressable>
                <HapticPressable
                  accessibilityLabel="Join a pack with a code"
                  style={styles.noPackSecondary}
                  onPress={() => router.push('/(tabs)/challenges/join')}
                >
                  <Text style={styles.noPackSecondaryText}>Join with a code</Text>
                </HapticPressable>
              </View>
            </View>
          </View>
        ) : dashError ? (
          <View style={styles.noPackCard}>
            <ThemedText variant="small" caps style={styles.noPackEyebrow}>
              Dashboard failed
            </ThemedText>
            <ThemedText variant="h3" style={styles.noPackTitle}>
              {dashErrorObj instanceof Error
                ? dashErrorObj.message
                : 'Could not load pack stats right now.'}
            </ThemedText>
            <HapticPressable
              accessibilityLabel="Retry loading dashboard"
              style={styles.noPackPrimary}
              onPress={() => {
                void refetch();
              }}
            >
              <Text style={styles.noPackPrimaryText}>Retry</Text>
            </HapticPressable>
          </View>
        ) : (
          <>
            {activePenaltyQuery.data ? (
              <View style={styles.section}>
                <ThemedText variant="small" caps style={styles.sectionTitle}>
                  Current consequence
                </ThemedText>
                <ActivePenaltyCard
                  penalty={activePenaltyQuery.data}
                  onPress={() => setPenaltySheetVisible(true)}
                />
              </View>
            ) : null}
            <View style={styles.weekHeader}>
              <ThemedText variant="h3" caps style={styles.weekTitle}>
                {homePack.name}
              </ThemedText>
              <ThemedText variant="micro" color={COLORS.text.muted} caps style={styles.leagueLabel}>
                {`${homePack.categoryLabel} • ${homePack.memberHint}`}
              </ThemedText>
            </View>

            <View style={styles.ringContainer}>
              <ProgressRing
                sessionsCompleted={sessionsCompleted}
                sessionsTotal={sessionsTotal}
                fraudCount={fraudCount}
              />
            </View>

            <View style={styles.section}>
              <HeatMapCard
                activeSessions={activeSessions}
                geofencePolygon={activeChallenge?.geofence_polygon ?? null}
              />
            </View>

            <View style={styles.section}>
              <WallOfGloryShame members={dashData?.members ?? []} proofs={dashData?.proofs ?? []} />
            </View>

            <View style={styles.section}>
              <ThemedText variant="small" caps style={styles.sectionTitle}>
                Daily Proof Feed
              </ThemedText>
              {combinedFeed.length === 0 ? (
                <View style={styles.emptyFeed}>
                  <ThemedText variant="small" color={COLORS.text.muted}>
                    No proofs yet today. Be the first.
                  </ThemedText>
                </View>
              ) : (
                <View style={styles.feedList}>
                  {combinedFeed.map((item) => (
                    <ProofFeedCard
                      key={item.id}
                      item={item}
                      onDelete={
                        item.localLogId
                          ? () => {
                              Alert.alert(
                                'Remove proof?',
                                'This will remove the local proof card from your feed history.',
                                [
                                  { text: 'Cancel', style: 'cancel' },
                                  {
                                    text: 'Remove',
                                    style: 'destructive',
                                    onPress: () => removeWorkoutLog(item.localLogId ?? ''),
                                  },
                                ],
                              );
                            }
                          : undefined
                      }
                      onUpdateCaption={
                        item.localLogId
                          ? (caption) => updateWorkoutLogCaption(item.localLogId ?? '', caption)
                          : undefined
                      }
                    />
                  ))}
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>

      <ProofCTABar />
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.bg.secondary,
    backgroundColor: COLORS.bg.primary,
    zIndex: 10,
  },
  appBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  menuBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.brand.gold,
    letterSpacing: -0.5,
    textTransform: 'uppercase',
    textShadowColor: COLORS.ui.overlayGold50,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  appBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  streakChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 92,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: COLORS.bg.elevated,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayGold20,
  },
  streakEmoji: {
    fontSize: 14,
  },
  streakCount: {
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  avatarContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: COLORS.brand.gold,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.brand.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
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
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.lg,
    gap: SPACING.xl,
  },
  weekHeader: {
    alignItems: 'center',
    gap: 4,
  },
  weekTitle: {
    textAlign: 'center',
    color: COLORS.text.primary,
    letterSpacing: 3,
  },
  leagueLabel: {
    letterSpacing: 1,
  },
  ringContainer: {
    alignItems: 'center',
  },
  section: {
    gap: SPACING.sm,
  },
  guestBanner: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.bg.secondary,
    gap: SPACING.xs,
  },
  guestBannerBtn: {
    marginTop: SPACING.xs,
    height: 38,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestBannerBtnText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
  },
  sectionTitle: {
    color: COLORS.text.primary,
    fontWeight: '700',
    letterSpacing: 2,
    paddingHorizontal: SPACING.xs,
  },
  emptyFeed: {
    padding: SPACING.xl,
    alignItems: 'center',
  },
  feedList: {
    gap: SPACING.md,
  },
  noPackState: {
    paddingTop: SPACING.lg,
    gap: SPACING.md,
  },
  noPackCard: {
    padding: SPACING.lg,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.bg.secondary,
    gap: SPACING.md,
  },
  noPackEyebrow: {
    color: COLORS.brand.gold,
    letterSpacing: 1.8,
  },
  noPackTitle: {
    color: COLORS.text.primary,
  },
  noPackBody: {
    lineHeight: 22,
  },
  noPackActions: {
    gap: SPACING.sm,
  },
  noPackPrimary: {
    height: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noPackPrimaryText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  noPackSecondary: {
    height: 44,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noPackSecondaryText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
  },
});
