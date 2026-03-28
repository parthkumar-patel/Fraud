import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Timer as TimerIcon } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { ThemedText } from '@/components/ui/ThemedText';
import { COLORS, SPACING, RADIUS, ANIMATION } from '@/constants/tokens';
import { useProofStore } from '@/store/proofStore';
import { useAuthStore } from '@/store/authStore';
import { useAuthGate } from '@/hooks/useAuthGate';

const DEFAULT_MIN_SESSION_MINUTES = 45;
const TEST_MIN_SESSION_MINUTES = 1;
const BOTTOM_NAV_HEIGHT = 56;
/** Tighter gap above tab bar for the idle CTA bar */
const BAR_ABOVE_TAB = 6;
const FAB_SIZE = 56;

export function ProofCTABar() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    isInsideGeofence,
    sessionStartedAt,
    workoutPausedAt,
    workoutPausedTotalMs,
    activeSessionChallengeId,
    startWorkoutSession,
  } = useProofStore();
  const { isGuest, session, user } = useAuthStore();
  const { ensureAuthenticated } = useAuthGate();
  const reminderIdRef = useRef<string | null>(null);
  const [ticker, setTicker] = useState(0);

  const minSessionMinutes =
    user?.email?.toLowerCase() === 'test@ubc.ca'
      ? TEST_MIN_SESSION_MINUTES
      : DEFAULT_MIN_SESSION_MINUTES;
  const sessionStartMs = sessionStartedAt?.getTime() ?? 0;
  const nowMs = new Date().getTime() + ticker * 0;
  const anchorMs = workoutPausedAt?.getTime() ?? nowMs;
  const sessionMinutes = sessionStartedAt
    ? Math.max(0, (anchorMs - sessionStartMs - workoutPausedTotalMs) / 60_000)
    : 0;

  const isAuthenticated = !!session && !isGuest;
  const isVisible = isAuthenticated && isInsideGeofence;
  const isWorkoutStarted = !!sessionStartedAt;
  const isReadyToFinish = isWorkoutStarted && sessionMinutes >= minSessionMinutes;
  const challengeId = activeSessionChallengeId ?? 'rec-north-rivals-s1';

  useEffect(() => {
    if (!sessionStartedAt || workoutPausedAt) return;
    const id = setInterval(() => setTicker((prev) => prev + 1), 1000);
    return () => clearInterval(id);
  }, [sessionStartedAt, workoutPausedAt]);

  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(1);

  useEffect(() => {
    if (!isVisible || !isWorkoutStarted) {
      pulseScale.value = withTiming(1, { duration: 180 });
      pulseOpacity.value = withTiming(1, { duration: 180 });
      return;
    }

    if (workoutPausedAt || !isReadyToFinish) {
      pulseScale.value = withTiming(1);
      pulseOpacity.value = withTiming(1);
      return;
    }

    pulseOpacity.value = withTiming(1);
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: ANIMATION.pulse.duration / 2 }),
        withTiming(1, { duration: ANIMATION.pulse.duration / 2 }),
      ),
      -1,
      false,
    );

    const hapticInterval = setInterval(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }, ANIMATION.pulse.duration);

    return () => {
      clearInterval(hapticInterval);
    };
  }, [isReadyToFinish, isVisible, isWorkoutStarted, workoutPausedAt, pulseOpacity, pulseScale]);

  useEffect(() => {
    if (!isVisible || isWorkoutStarted) {
      if (reminderIdRef.current) {
        Notifications.cancelScheduledNotificationAsync(reminderIdRef.current).catch(() => {});
        reminderIdRef.current = null;
      }
      return;
    }

    (async () => {
      const perm = await Notifications.getPermissionsAsync();
      const status =
        perm.status === 'granted'
          ? perm.status
          : (await Notifications.requestPermissionsAsync()).status;
      if (status !== 'granted') return;

      reminderIdRef.current = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Rec North nearby',
          body: 'Start your workout timer from the home screen, then add proof photos when you are ready.',
          data: { type: 'workout-reminder', challengeId, user: user?.email ?? 'unknown' },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 120 },
      });
    })();

    return () => {
      if (reminderIdRef.current) {
        Notifications.cancelScheduledNotificationAsync(reminderIdRef.current).catch(() => {});
        reminderIdRef.current = null;
      }
    };
  }, [challengeId, isVisible, isWorkoutStarted, user?.email]);

  const fabAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  function cancelReminder() {
    if (reminderIdRef.current) {
      Notifications.cancelScheduledNotificationAsync(reminderIdRef.current).catch(() => {});
      reminderIdRef.current = null;
    }
  }

  function openTimerModal() {
    if (!session || isGuest) {
      const allowed = ensureAuthenticated('/(modals)/workout-timer');
      if (!allowed) return;
    }
    cancelReminder();
    router.push('/(modals)/workout-timer');
  }

  function handleStartWorkout() {
    if (!session || isGuest) {
      const allowed = ensureAuthenticated('/(modals)/workout-timer');
      if (!allowed) return;
    }
    cancelReminder();
    startWorkoutSession(challengeId);
    router.push('/(modals)/workout-timer');
  }

  if (!isVisible) return null;

  const bottomFab = BOTTOM_NAV_HEIGHT + insets.bottom + SPACING.sm;
  const bottomBar = BOTTOM_NAV_HEIGHT + insets.bottom + BAR_ABOVE_TAB;

  if (isWorkoutStarted) {
    return (
      <Animated.View
        style={[styles.fabWrap, { bottom: bottomFab, right: SPACING.md }, fabAnimatedStyle]}
      >
        <HapticPressable
          accessibilityLabel="Open workout timer"
          feedbackType="medium"
          style={styles.fab}
          onPress={openTimerModal}
        >
          <TimerIcon color={COLORS.text.inverse} size={24} strokeWidth={2} />
        </HapticPressable>
      </Animated.View>
    );
  }

  return (
    <View style={[styles.barContainer, { bottom: bottomBar }]}>
      <HapticPressable
        accessibilityLabel="Start workout timer"
        feedbackType="medium"
        style={styles.bar}
        onPress={handleStartWorkout}
      >
        <TimerIcon color={COLORS.text.inverse} size={22} strokeWidth={2} />
        <ThemedText variant="small" caps style={styles.ctaText}>
          START WORKOUT TIMER
        </ThemedText>
      </HapticPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fabWrap: {
    position: 'absolute',
    zIndex: 40,
  },
  fab: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.brand.gold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 10,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
  },
  barContainer: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    zIndex: 40,
  },
  bar: {
    height: 52,
    borderRadius: RADIUS.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.brand.gold,
    shadowColor: COLORS.brand.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },
  ctaText: {
    color: COLORS.text.inverse,
    fontWeight: '900',
    letterSpacing: 2,
  },
});
