import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Camera, Pause, Play, Timer as TimerIcon, X } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '@/constants/tokens';
import { useProofStore } from '@/store/proofStore';
import { useAuthStore } from '@/store/authStore';
import { usePublishWorkoutProof } from '@/hooks/usePublishWorkoutProof';
import { isShortcutTestAccountEmail } from '@/lib/testAccounts';

const DEFAULT_MIN_SESSION_MINUTES = 45;
const TEST_MIN_SESSION_MINUTES = 1;
const MOTIVATION_LINES = [
  'Every clean minute makes the proof stronger.',
  'Stay steady. You only need one clean finish, not noise.',
  'Keep your phone nearby so the proof shot is easy when you are ready.',
];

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
  const [isLeavingFlow, setIsLeavingFlow] = useState(false);
  const {
    sessionStartedAt,
    workoutPausedAt,
    workoutPausedTotalMs,
    pauseWorkoutSession,
    resumeWorkoutSession,
    pendingWorkoutPhotos,
    finishWorkoutSession,
    discardWorkoutSession,
  } = useProofStore();
  const { user } = useAuthStore();
  const { publishWorkoutProof } = usePublishWorkoutProof();

  const minSessionMinutes = isShortcutTestAccountEmail(user?.email)
    ? TEST_MIN_SESSION_MINUTES
    : DEFAULT_MIN_SESSION_MINUTES;

  useEffect(() => {
    if (!sessionStartedAt && !isLeavingFlow) {
      router.back();
    }
  }, [isLeavingFlow, sessionStartedAt, router]);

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
  const progress = Math.max(0, Math.min(1, sessionMinutes / minSessionMinutes));

  const motivation = useMemo(() => {
    if (workoutPausedAt) return 'Paused. Resume when you are ready to keep the session clean.';
    if (isSessionReady) {
      return pendingWorkoutPhotos.length > 0
        ? 'Minimum met. Capture one more shot or finish whenever you feel good about the proof.'
        : 'Minimum met. Open camera and grab a clean proof shot to lock this in.';
    }
    const index = Math.min(
      MOTIVATION_LINES.length - 1,
      Math.floor(progress * MOTIVATION_LINES.length),
    );
    return MOTIVATION_LINES[index] ?? MOTIVATION_LINES[0];
  }, [isSessionReady, pendingWorkoutPhotos.length, progress, workoutPausedAt]);

  const openCamera = useCallback(() => {
    router.push('/(modals)/proof-camera');
  }, [router]);

  const confirmFinish = useCallback(() => {
    if (!isSessionReady || pendingWorkoutPhotos.length === 0) return;
    Alert.alert(
      'Finish workout?',
      `Log this session with ${pendingWorkoutPhotos.length} photo(s).`,
      [
        { text: 'Keep going', style: 'cancel' },
        {
          text: 'Finish',
          style: 'default',
          onPress: () => {
            setIsLeavingFlow(true);
            const completedLog = finishWorkoutSession(pendingWorkoutPhotos);
            publishWorkoutProof(completedLog, {
              onError: (error) => {
                setTimeout(() => {
                  Alert.alert(
                    'Workout saved locally',
                    `${error.message} Your local proof card is still saved on this device.`,
                  );
                }, 0);
              },
              onSuccess: (result) => {
                if (result.progressionSyncStatus === 'failed') {
                  setTimeout(() => {
                    Alert.alert(
                      'Workout logged',
                      'Your proof is saved. Progression sync will catch up the next time the reward service responds cleanly.',
                    );
                  }, 0);
                }
              },
            });
            router.replace('/(tabs)');
          },
        },
      ],
    );
  }, [finishWorkoutSession, isSessionReady, pendingWorkoutPhotos, publishWorkoutProof, router]);

  const confirmDiscard = useCallback(() => {
    const photoCopy =
      pendingWorkoutPhotos.length > 0
        ? ` ${pendingWorkoutPhotos.length} queued photo${pendingWorkoutPhotos.length === 1 ? '' : 's'} will also be removed.`
        : '';

    Alert.alert(
      'Discard this session?',
      `This ends the workout early and it will not be recorded.${photoCopy}`,
      [
        { text: 'Keep session', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            setIsLeavingFlow(true);
            discardWorkoutSession();
            router.replace('/(tabs)');
          },
        },
      ],
    );
  }, [discardWorkoutSession, pendingWorkoutPhotos.length, router]);

  if (!sessionStartedAt) {
    return <View style={styles.blank} />;
  }

  return (
    <LinearGradient
      colors={[COLORS.bg.secondary, COLORS.bg.primary]}
      style={[
        styles.root,
        { paddingTop: insets.top + SPACING.md, paddingBottom: insets.bottom + SPACING.lg },
      ]}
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
        <View
          style={[styles.queueChip, pendingWorkoutPhotos.length === 0 && styles.queueChipMuted]}
        >
          <Text
            style={[
              styles.queueChipText,
              pendingWorkoutPhotos.length === 0 && styles.queueChipTextMuted,
            ]}
          >
            {pendingWorkoutPhotos.length > 0
              ? `${pendingWorkoutPhotos.length} proof queued`
              : 'No proof yet'}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.statusCard}>
          <View style={styles.progressRow}>
            <Text style={styles.progressLabel}>
              {isSessionReady ? 'Minimum complete' : 'Minimum session progress'}
            </Text>
            <Text style={styles.progressValue}>{Math.round(progress * 100)}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.max(8, progress * 100)}%` }]} />
          </View>
          <Text style={styles.motivationText}>{motivation}</Text>
        </View>

        <View style={styles.clockWrap}>
          <Text style={styles.clock}>{formatElapsed(elapsedMs)}</Text>
          <Text style={styles.subLabel}>
            {workoutPausedAt
              ? 'Timer paused'
              : isSessionReady
                ? 'You are ready for proof'
                : `${Math.ceil(remainingSec / 60)} min left for minimum session`}
          </Text>
        </View>

        <View style={styles.actionStack}>
          <View style={styles.actionRow}>
            <HapticPressable
              accessibilityLabel={workoutPausedAt === null ? 'Pause workout' : 'Resume workout'}
              feedbackType="medium"
              style={styles.secondaryBtn}
              onPress={() => {
                if (workoutPausedAt === null) pauseWorkoutSession();
                else resumeWorkoutSession();
              }}
            >
              {workoutPausedAt === null ? (
                <Pause color={COLORS.text.primary} size={18} strokeWidth={2} />
              ) : (
                <Play color={COLORS.text.primary} size={18} strokeWidth={2} />
              )}
              <Text style={styles.secondaryBtnText}>
                {workoutPausedAt === null ? 'Pause' : 'Resume'}
              </Text>
            </HapticPressable>

            <HapticPressable
              accessibilityLabel="Discard workout session"
              feedbackType="warning"
              style={styles.discardBtn}
              onPress={confirmDiscard}
            >
              <Text style={styles.discardBtnText}>End early</Text>
            </HapticPressable>
          </View>

          <HapticPressable
            accessibilityLabel="Open camera to capture workout proof"
            feedbackType="medium"
            style={styles.primaryBtn}
            onPress={openCamera}
          >
            <Camera color={COLORS.text.inverse} size={20} strokeWidth={2} />
            <View style={styles.primaryCopy}>
              <Text style={styles.primaryBtnText}>Open camera</Text>
              <Text style={styles.primaryBtnSubtext}>
                {isSessionReady ? 'Capture proof now' : 'You can shoot early and finish later'}
              </Text>
            </View>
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
              {isSessionReady
                ? pendingWorkoutPhotos.length > 0
                  ? 'Finish workout'
                  : 'Add proof to finish'
                : 'Finish locked until minimum time'}
            </Text>
          </HapticPressable>
        </View>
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
    gap: SPACING.sm,
  },
  iconBtn: {
    width: 48,
    height: 48,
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
  queueChip: {
    minWidth: 108,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayGreen10,
    borderWidth: 1,
    borderColor: COLORS.border.verified,
    alignItems: 'center',
  },
  queueChipMuted: {
    backgroundColor: COLORS.bg.elevated,
    borderColor: COLORS.border.default,
  },
  queueChipText: {
    color: COLORS.brand.green,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  queueChipTextMuted: {
    color: COLORS.text.muted,
  },
  body: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'space-between',
    gap: SPACING.xl,
  },
  statusCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.6,
  },
  progressValue: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  progressTrack: {
    height: 10,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bg.primary,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.brand.gold,
  },
  motivationText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 22,
  },
  clockWrap: {
    alignItems: 'center',
    gap: SPACING.md,
  },
  clock: {
    fontSize: 88,
    fontWeight: '900',
    color: COLORS.text.primary,
    fontFamily: TYPOGRAPHY.fonts.mono,
    letterSpacing: -3,
    lineHeight: 96,
  },
  subLabel: {
    fontSize: TYPOGRAPHY.sizes.body,
    color: COLORS.text.secondary,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: SPACING.md,
  },
  actionStack: {
    gap: SPACING.md,
  },
  actionRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: 54,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg.elevated,
    flexDirection: 'row',
    gap: 8,
  },
  secondaryBtnText: {
    color: COLORS.text.primary,
    fontWeight: '800',
    fontSize: TYPOGRAPHY.sizes.small,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  discardBtn: {
    minWidth: 116,
    minHeight: 54,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.fraud,
    backgroundColor: COLORS.ui.overlayRed40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
  },
  discardBtnText: {
    color: COLORS.text.primary,
    fontWeight: '900',
    fontSize: TYPOGRAPHY.sizes.small,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 66,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.brand.gold,
    paddingHorizontal: SPACING.lg,
  },
  primaryCopy: {
    gap: 2,
  },
  primaryBtnText: {
    color: COLORS.text.inverse,
    fontWeight: '900',
    fontSize: TYPOGRAPHY.sizes.body,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  primaryBtnSubtext: {
    color: COLORS.ui.overlayBlack65,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
  },
  finishBtn: {
    minHeight: 56,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.green,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
  },
  finishBtnDisabled: {
    backgroundColor: COLORS.bg.elevated,
    opacity: 0.7,
  },
  finishBtnText: {
    color: COLORS.text.inverse,
    fontWeight: '900',
    fontSize: TYPOGRAPHY.sizes.small,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  finishBtnTextDisabled: {
    color: COLORS.text.muted,
  },
});
