import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  Image,
} from 'react-native';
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
import { ThemedText } from '@/components/ui/ThemedText';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/constants/tokens';
import { useAuthGate } from '@/hooks/useAuthGate';
import type { ProofFeedItem } from '@/hooks/useProofFeed';

// Hardcoded active challenge for Sprint S1
// In S2, this will come from the user's active challenge query
const ACTIVE_CHALLENGE_ID = 'rec-north-rivals-s1';
const ACTIVE_CHALLENGE: {
  id: string;
  name: string;
  geofence_polygon: null;
  min_session_minutes: number;
} = {
  id: ACTIVE_CHALLENGE_ID,
  name: 'Rec North',
  geofence_polygon: null,
  min_session_minutes: 45,
};

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user, isGuest } = useAuthStore();
  const proofStore = useProofStore();
  const { ensureAuthenticated } = useAuthGate();

  const activeChallengeId = isGuest ? null : ACTIVE_CHALLENGE_ID;

  // Geofence watcher (authenticated users only)
  useGeofence(isGuest ? null : (ACTIVE_CHALLENGE as never));

  const isInsideGeofence = proofStore.isInsideGeofence;
  const workoutLogs = proofStore.workoutLogs;

  // Data queries
  const { data: dashData, isLoading: dashLoading, refetch } = useDashboard(activeChallengeId);
  const { data: memberData } = useChallengeMember(activeChallengeId);
  const { data: proofFeed = [] } = useProofFeed(activeChallengeId);
  const { data: activeSessions = [] } = useActiveSessions(activeChallengeId);

  const todayIso = new Date().toISOString().slice(0, 10);
  const localTodayWorkouts = workoutLogs.filter(
    (log) => log.challengeId === ACTIVE_CHALLENGE_ID && log.endedAt.slice(0, 10) === todayIso,
  ).length;
  const sessionsCompleted = Math.max(memberData?.sessions_completed ?? 0, localTodayWorkouts);
  const sessionsTotal = 4; // Sprint S1: 4 sessions per week
  const fraudCount = memberData?.fraud_status && memberData.fraud_status !== 'clean' ? 1 : 0;

  const avatarUrl = user?.user_metadata?.['avatar_url'];
  const localFeedItems: ProofFeedItem[] = workoutLogs
    .filter((log) => log.challengeId === ACTIVE_CHALLENGE_ID)
    .map((log) => {
      const photos = log.photos.length > 0 ? log.photos : [];
      const firstUri = photos[0]?.uri ?? null;
      return {
        id: `local-${log.id}`,
        user_id: user?.id ?? 'local-user',
        status: 'approved' as const,
        session_date: log.endedAt.slice(0, 10),
        media_duration_sec: log.durationMinutes * 60,
        media_url: firstUri,
        media_thumbnail_url: firstUri,
        created_at: log.endedAt,
        localPhotos: photos.length > 0 ? photos : null,
        users: {
          username: user?.user_metadata?.['username'] ?? user?.email ?? 'You',
          display_name: user?.user_metadata?.['display_name'] ?? 'You',
          avatar_url: avatarUrl ?? null,
        },
      };
    });
  const combinedFeed: ProofFeedItem[] = [...localFeedItems, ...proofFeed]
    .sort((a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime())
    .filter((item, index, arr) => arr.findIndex((x) => x.id === item.id) === index);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Geofence entry banner (absolute, slides from top) */}
      <GeofenceEntryBanner
        challengeName={ACTIVE_CHALLENGE.name}
        visible={isInsideGeofence}
        onDismiss={() => {}}
      />

      {/* App Bar */}
      <View style={styles.appBar}>
        <View style={styles.appBarLeft}>
          <TouchableOpacity style={styles.menuBtn}>
            <Menu color={COLORS.brand.gold} size={24} strokeWidth={1.5} />
          </TouchableOpacity>
          <Text style={styles.wordmark}>FRAUD</Text>
        </View>
        <View style={styles.appBarRight}>
          {/* Streak chip */}
          <View style={styles.streakChip}>
            <Text style={styles.streakEmoji}>🔥</Text>
            <Text style={styles.streakCount}>14</Text>
          </View>
          {/* Avatar */}
          <View style={styles.avatarContainer}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Text style={styles.avatarInitial}>
                  {(user?.email ?? 'U').charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
          </View>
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
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 56 + insets.bottom + SPACING.xl + 56 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={dashLoading}
            onRefresh={refetch}
            tintColor={COLORS.brand.gold}
          />
        }
      >
        {/* Week header */}
        <View style={styles.weekHeader}>
          <ThemedText variant="h3" caps style={styles.weekTitle}>
            Week 4: The Tax Season
          </ThemedText>
          <ThemedText variant="micro" color={COLORS.text.muted} caps style={styles.leagueLabel}>
            UBC Performance League • Division 1
          </ThemedText>
        </View>

        {/* Progress Ring */}
        <View style={styles.ringContainer}>
          <ProgressRing
            sessionsCompleted={sessionsCompleted}
            sessionsTotal={sessionsTotal}
            fraudCount={fraudCount}
          />
        </View>

        {/* Heat Map */}
        <View style={styles.section}>
          <HeatMapCard activeSessions={activeSessions} geofencePolygon={null} />
        </View>

        {/* Wall of Glory & Shame */}
        <View style={styles.section}>
          <WallOfGloryShame members={dashData?.members ?? []} proofs={dashData?.proofs ?? []} />
        </View>

        {/* Daily Proof Feed */}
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
                <ProofFeedCard key={item.id} item={item} />
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Persistent CTA Bar */}
      <ProofCTABar />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
  },
  appBar: {
    height: 56,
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
    padding: 4,
  },
  wordmark: {
    fontSize: 22,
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
    paddingHorizontal: 10,
    paddingVertical: 4,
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
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.brand.gold,
    overflow: 'hidden',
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
    fontSize: 14,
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
});
