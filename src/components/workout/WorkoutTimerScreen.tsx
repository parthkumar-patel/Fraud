import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { X, Camera, Timer as TimerIcon } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '@/constants/tokens';
import { useProofStore } from '@/store/proofStore';
import { useAuthStore } from '@/store/authStore';

const DEFAULT_MIN_SESSION_MINUTES = 45;
const TEST_MIN_SESSION_MINUTES = 1;

function formatElapsed(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function WorkoutTimerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const {
    sessionStartedAt,
    workoutPausedAt,
    workoutPausedTotalMs,
    pauseWorkoutSession,
    resumeWorkoutSession,
    pendingWorkoutPhotos,
    finishWorkoutSession,
  } = useProofStore();
  const { user } = useAuthStore();

  const minSessionMinutes =
    user?.email?.toLowerCase() === 'test@ubc.ca'
      ? TEST_MIN_SESSION_MINUTES
      : DEFAULT_MIN_SESSION_MINUTES;

  useEffect(() => {
    if (!sessionStartedAt) {
      router.back();
      return;
    }
  }, [sessionStartedAt, router]);

  useEffect(() => {
    if (!sessionStartedAt || workoutPausedAt) return;
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => clearInterval(id);
  }, [sessionStartedAt, workoutPausedAt]);

  const anchorMs = workoutPausedAt?.getTime() ?? nowMs;
  const sessionStartMs = sessionStartedAt?.getTime() ?? 0;
  const elapsedMs = sessionStartedAt
    ? Math.max(0, anchorMs - sessionStartMs - workoutPausedTotalMs)
    : 0;
  const sessionMinutes = elapsedMs / 60_000;
  const isSessionReady = sessionMinutes >= minSessionMinutes;
  const remainingSec = Math.max(0, Math.ceil(minSessionMinutes * 60_000 - elapsedMs) / 1000);

  const openCamera = useCallback(() => {
    router.push('/(modals)/proof-camera');
  }, [router]);

  const confirmFinish = useCallback(() => {
    if (!isSessionReady || pendingWorkoutPhotos.length === 0) return;
    Alert.alert(
      'Finish workout?',
      `Log this session with ${pendingWorkoutPhotos.length} photo(s).`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Finish',
          style: 'default',
          onPress: () => {
            finishWorkoutSession(pendingWorkoutPhotos);
            router.replace('/(tabs)');
          },
        },
      ],
    );
  }, [finishWorkoutSession, isSessionReady, pendingWorkoutPhotos, router]);

  if (!sessionStartedAt) {
    return <View style={styles.blank} />;
  }

  return (
    <LinearGradient
      colors={[COLORS.bg.secondary, COLORS.bg.primary]}
      style={[styles.root, { paddingTop: insets.top + SPACING.md }]}
    >
      <View style={styles.header}>
        <HapticPressable
          accessibilityLabel="Close workout timer"
          feedbackType="light"
          style={styles.iconBtn}
          onPress={() => router.back()}
        >
          <X color={COLORS.text.primary} size={24} strokeWidth={2} />
        </HapticPressable>
        <View style={styles.headerCenter}>
          <TimerIcon color={COLORS.brand.gold} size={18} strokeWidth={2} />
          <Text style={styles.headerTitle}>Session</Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.body}>
        <Text style={styles.clock}>{formatElapsed(elapsedMs)}</Text>
        <Text style={styles.subLabel}>
          {workoutPausedAt
            ? 'Paused'
            : isSessionReady
              ? 'Minimum met — capture proof when you are ready'
              : `${Math.ceil(remainingSec / 60)} min left for minimum session`}
        </Text>

        {pendingWorkoutPhotos.length > 0 ? (
          <View style={styles.photoChip}>
            <Text style={styles.photoChipText}>
              {pendingWorkoutPhotos.length} proof photo
              {pendingWorkoutPhotos.length === 1 ? '' : 's'} queued
            </Text>
          </View>
        ) : null}

        <HapticPressable
          accessibilityLabel={workoutPausedAt === null ? 'Pause workout' : 'Resume workout'}
          feedbackType="medium"
          style={styles.secondaryBtn}
          onPress={() => {
            if (workoutPausedAt === null) pauseWorkoutSession();
            else resumeWorkoutSession();
          }}
        >
          <Text style={styles.secondaryBtnText}>
            {workoutPausedAt === null ? 'Pause' : 'Resume'}
          </Text>
        </HapticPressable>

        <HapticPressable
          accessibilityLabel="Open camera to capture workout proof"
          feedbackType="medium"
          style={styles.primaryBtn}
          onPress={openCamera}
        >
          <Camera color={COLORS.text.inverse} size={22} strokeWidth={2} />
          <Text style={styles.primaryBtnText}>Open camera</Text>
        </HapticPressable>

        <HapticPressable
          accessibilityLabel="Finish workout and save session"
          feedbackType="heavy"
          style={[
            styles.finishBtn,
            (!isSessionReady || pendingWorkoutPhotos.length === 0) && styles.finishBtnDisabled,
          ]}
          disabled={!isSessionReady || pendingWorkoutPhotos.length === 0}
          onPress={confirmFinish}
        >
          <Text
            style={[
              styles.finishBtnText,
              (!isSessionReady || pendingWorkoutPhotos.length === 0) &&
                styles.finishBtnTextDisabled,
            ]}
          >
            Finish workout
          </Text>
        </HapticPressable>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  blank: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
  },
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.lg,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '800',
    color: COLORS.text.primary,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  headerSpacer: {
    width: 44,
  },
  body: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    gap: SPACING.lg,
  },
  clock: {
    fontSize: 64,
    fontWeight: '900',
    color: COLORS.text.primary,
    fontFamily: TYPOGRAPHY.fonts.mono,
    letterSpacing: 2,
    marginTop: SPACING.xl,
  },
  subLabel: {
    fontSize: TYPOGRAPHY.sizes.small,
    color: COLORS.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: SPACING.md,
  },
  photoChip: {
    paddingVertical: 10,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayBlack45,
    borderWidth: 1,
    borderColor: COLORS.brand.green,
  },
  photoChipText: {
    color: COLORS.brand.green,
    fontWeight: '800',
    fontSize: TYPOGRAPHY.sizes.small,
    letterSpacing: 0.5,
  },
  secondaryBtn: {
    marginTop: SPACING.md,
    minWidth: 200,
    height: 48,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg.elevated,
  },
  secondaryBtnText: {
    color: COLORS.text.primary,
    fontWeight: '800',
    fontSize: TYPOGRAPHY.sizes.small,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    minWidth: 260,
    height: 56,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
  },
  primaryBtnText: {
    color: COLORS.text.inverse,
    fontWeight: '900',
    fontSize: TYPOGRAPHY.sizes.small,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  finishBtn: {
    minWidth: 260,
    height: 52,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.brand.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishBtnDisabled: {
    backgroundColor: COLORS.bg.elevated,
    opacity: 0.5,
  },
  finishBtnText: {
    color: COLORS.text.inverse,
    fontWeight: '900',
    fontSize: TYPOGRAPHY.sizes.small,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  finishBtnTextDisabled: {
    color: COLORS.text.muted,
  },
});
