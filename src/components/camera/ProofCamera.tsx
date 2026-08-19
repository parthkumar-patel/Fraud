import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlipHorizontal, X } from 'lucide-react-native';
import { useProofStore } from '@/store/proofStore';
import { useAuthStore } from '@/store/authStore';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { ShutterButton } from './ShutterButton';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '@/constants/tokens';
import { usePublishWorkoutProof } from '@/hooks/usePublishWorkoutProof';
import { isShortcutTestAccountEmail } from '@/lib/testAccounts';

const DEFAULT_MIN_SESSION_MINUTES = 45;
const TEST_MIN_SESSION_MINUTES = 1;
const TIME_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
};
const LOCAL_PREVIEW_BLURHASH = 'L23I?w00~qRjM{IUWBj[00%M{';

function formatElapsed(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ProofCamera() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<'front' | 'back'>('back');
  const [nowTick, setNowTick] = useState(0);
  const [capturedPhotoUri, setCapturedPhotoUri] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLeavingFlow, setIsLeavingFlow] = useState(false);

  const cameraRef = useRef<CameraView>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { user } = useAuthStore();
  const {
    sessionStartedAt,
    workoutPausedAt,
    workoutPausedTotalMs,
    pendingWorkoutPhotos,
    addPendingWorkoutPhoto,
    finishWorkoutSession,
  } = useProofStore();
  const { publishWorkoutProof } = usePublishWorkoutProof();
  const minSessionMinutes = isShortcutTestAccountEmail(user?.email)
    ? TEST_MIN_SESSION_MINUTES
    : DEFAULT_MIN_SESSION_MINUTES;

  useEffect(() => {
    if (!sessionStartedAt && !isLeavingFlow) {
      router.replace('/(modals)/workout-timer');
    }
  }, [isLeavingFlow, sessionStartedAt, router]);

  useEffect(() => {
    if (!sessionStartedAt || workoutPausedAt !== null) {
      return;
    }

    timerRef.current = setInterval(() => {
      setNowTick(Date.now());
    }, 500);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [sessionStartedAt, workoutPausedAt]);

  const sessionAnchorMs = workoutPausedAt?.getTime() ?? nowTick;
  const elapsedMs = sessionStartedAt
    ? Math.max(0, sessionAnchorMs - sessionStartedAt.getTime() - workoutPausedTotalMs)
    : 0;
  const sessionMinutes = elapsedMs / 60_000;
  const isSessionReady = sessionMinutes >= minSessionMinutes;
  const remainingReadySeconds = isSessionReady
    ? 0
    : Math.ceil((minSessionMinutes * 60_000 - elapsedMs) / 1000);

  const handleClose = useCallback(() => {
    if (isSubmitting) return;
    router.back();
  }, [isSubmitting, router]);

  const captureAnytimePhoto = useCallback(async () => {
    if (!cameraRef.current || isSubmitting) return;
    try {
      const result = await cameraRef.current.takePictureAsync({
        quality: 0.85,
        skipProcessing: true,
      });
      if (result?.uri) {
        setCapturedPhotoUri(result.uri);
      }
    } catch {
      Alert.alert('Photo capture failed', 'Please try again.');
    }
  }, [isSubmitting]);

  const addCurrentToSession = useCallback(() => {
    if (!capturedPhotoUri || isSubmitting) return;
    const takenAt = new Date().toISOString();
    addPendingWorkoutPhoto({ uri: capturedPhotoUri, takenAt });
    setCapturedPhotoUri(null);
  }, [addPendingWorkoutPhoto, capturedPhotoUri, isSubmitting]);

  const finishWithCurrent = useCallback(() => {
    if (!capturedPhotoUri || isSubmitting || !sessionStartedAt || !isSessionReady) return;
    const takenAt = new Date().toISOString();
    const current = { uri: capturedPhotoUri, takenAt };
    const all = [...useProofStore.getState().pendingWorkoutPhotos, current];
    setIsSubmitting(true);
    setIsLeavingFlow(true);
    const completedLog = finishWorkoutSession(all);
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
        setTimeout(() => {
          Alert.alert(
            'Workout logged',
            result.progressionSyncStatus === 'failed'
              ? 'Your session proof is saved. Progression sync will retry when the reward service responds cleanly.'
              : 'Your session and proof photos are saved.',
          );
        }, 0);
      },
    });
    router.replace('/(tabs)');
  }, [
    capturedPhotoUri,
    finishWorkoutSession,
    isSessionReady,
    isSubmitting,
    publishWorkoutProof,
    router,
    sessionStartedAt,
  ]);

  if (!permission) return <View style={styles.container} />;

  if (!permission.granted) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.permText}>Camera permission required</Text>
        <HapticPressable
          accessibilityLabel="Grant camera access"
          feedbackType="medium"
          style={styles.permBtn}
          onPress={() => {
            void requestPermission();
          }}
        >
          <Text style={styles.permBtnText}>Grant Access</Text>
        </HapticPressable>
      </View>
    );
  }

  if (!sessionStartedAt) {
    return <View style={styles.container} />;
  }

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing={facing} mode="picture" />

      <View style={styles.scrim} pointerEvents="none" />

      <View
        style={[
          styles.uiOverlay,
          { paddingTop: insets.top + SPACING.md, paddingBottom: insets.bottom + SPACING.lg },
        ]}
      >
        <View style={styles.topBar}>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>Photo proof</Text>
          </View>

          <View style={styles.topActions}>
            <View style={styles.sessionChip}>
              <Text style={styles.sessionChipLabel}>Session</Text>
              <Text style={styles.sessionChipValue}>{formatElapsed(elapsedMs)}</Text>
            </View>
            {pendingWorkoutPhotos.length > 0 ? (
              <View style={styles.queueChip}>
                <Text style={styles.queueChipText}>{pendingWorkoutPhotos.length} queued</Text>
              </View>
            ) : null}
            <HapticPressable
              accessibilityLabel="Close camera"
              feedbackType="light"
              style={styles.closeBtn}
              onPress={handleClose}
              disabled={isSubmitting}
            >
              <X color={COLORS.text.primary} size={22} strokeWidth={2} />
            </HapticPressable>
          </View>
        </View>

        <View style={styles.centerGuide} pointerEvents="none">
          <View style={styles.viewfinder}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
          </View>
        </View>

        <View style={styles.bottomDock}>
          <View style={styles.statusCard}>
            <Text style={styles.statusEyebrow}>
              Rec North • {new Date().toLocaleTimeString('en-US', TIME_FORMAT_OPTIONS)}
            </Text>
            <Text style={styles.statusTitle}>
              {isSessionReady ? 'Minimum met' : `${Math.ceil(remainingReadySeconds / 60)} min left`}
            </Text>
            <Text style={styles.statusBody}>
              {isSessionReady
                ? 'Take a clean photo, queue extras if you want, then finish from the review sheet.'
                : 'You can capture now, but the workout only finishes once the minimum time is met.'}
            </Text>
          </View>

          <View style={styles.captureRow}>
            <HapticPressable
              accessibilityLabel="Flip camera"
              feedbackType="light"
              style={styles.flipBtn}
              onPress={() => setFacing((f) => (f === 'back' ? 'front' : 'back'))}
            >
              <FlipHorizontal color={COLORS.brand.gold} size={20} strokeWidth={1.8} />
              <Text style={styles.flipBtnText}>Flip</Text>
            </HapticPressable>

            <ShutterButton
              isReady={isSessionReady}
              isRecording={false}
              remainingReadySeconds={remainingReadySeconds}
              onPress={captureAnytimePhoto}
            />

            <View style={styles.captureHint}>
              <Text style={styles.captureHintValue}>
                {pendingWorkoutPhotos.length > 0 ? pendingWorkoutPhotos.length : '--'}
              </Text>
              <Text style={styles.captureHintLabel}>queued</Text>
            </View>
          </View>
        </View>
      </View>

      {capturedPhotoUri ? (
        <View style={styles.reviewOverlay}>
          <Image
            source={{ uri: capturedPhotoUri }}
            style={styles.reviewImage}
            contentFit="cover"
            placeholder={{ blurhash: LOCAL_PREVIEW_BLURHASH }}
          />
          <View style={styles.reviewPanel}>
            <Text style={styles.reviewTitle}>Keep this shot?</Text>
            <Text style={styles.reviewBody}>
              {isSessionReady
                ? 'Queue it for later or finish the workout with this proof right now.'
                : 'Add it to the session now and keep training until the minimum time is unlocked.'}
            </Text>
            <View style={styles.reviewRow}>
              <HapticPressable
                accessibilityLabel="Retake photo"
                feedbackType="light"
                style={[styles.reviewBtn, styles.retakeBtn]}
                onPress={() => setCapturedPhotoUri(null)}
                disabled={isSubmitting}
              >
                <Text style={styles.retakeText}>Retake</Text>
              </HapticPressable>
              <HapticPressable
                accessibilityLabel="Add photo to workout session"
                feedbackType="medium"
                style={[styles.reviewBtn, styles.addBtn]}
                onPress={addCurrentToSession}
                disabled={isSubmitting}
              >
                <Text style={styles.addText}>Queue shot</Text>
              </HapticPressable>
            </View>
            {isSessionReady ? (
              <HapticPressable
                accessibilityLabel="Finish workout and save all photos"
                feedbackType="heavy"
                style={[styles.reviewBtn, styles.finishBtn]}
                onPress={finishWithCurrent}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color={COLORS.text.inverse} />
                ) : (
                  <Text style={styles.finishText}>Finish with this photo</Text>
                )}
              </HapticPressable>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.ui.black,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  permText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
  },
  permBtn: {
    backgroundColor: COLORS.brand.gold,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  permBtnText: {
    color: COLORS.text.inverse,
    fontWeight: '700',
    fontSize: TYPOGRAPHY.sizes.body,
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.ui.overlayBlack45,
    opacity: 0.7,
  },
  uiOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayBlack45,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.brand.red,
  },
  liveText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  topActions: {
    alignItems: 'flex-end',
    gap: SPACING.xs,
  },
  sessionChip: {
    minWidth: 112,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
    backgroundColor: COLORS.ui.overlayBlack45,
    alignItems: 'center',
  },
  sessionChipLabel: {
    color: COLORS.text.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  sessionChipValue: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
    fontFamily: TYPOGRAPHY.fonts.mono,
    letterSpacing: 1,
  },
  queueChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayGreen10,
    borderWidth: 1,
    borderColor: COLORS.border.verified,
  },
  queueChipText: {
    color: COLORS.brand.green,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  closeBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.ui.overlayBlack45,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
  },
  centerGuide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewfinder: {
    width: 250,
    height: 250,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 38,
    height: 38,
    borderColor: COLORS.brand.gold,
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 2, borderLeftWidth: 2 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 2, borderRightWidth: 2 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 2, borderLeftWidth: 2 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 2, borderRightWidth: 2 },
  bottomDock: {
    gap: SPACING.md,
  },
  statusCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
    backgroundColor: COLORS.ui.overlayBlack45,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.lg,
    gap: SPACING.xs,
  },
  statusEyebrow: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  statusTitle: {
    color: COLORS.text.primary,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  statusBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 22,
  },
  captureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  flipBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.ui.overlayBlack45,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  flipBtnText: {
    color: COLORS.text.secondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  captureHint: {
    width: 72,
    alignItems: 'center',
    gap: 2,
  },
  captureHintValue: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
  },
  captureHintLabel: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
  },
  reviewOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.bg.primary,
    zIndex: 20,
  },
  reviewImage: {
    flex: 1,
    width: '100%',
  },
  reviewPanel: {
    padding: SPACING.md,
    gap: SPACING.md,
    backgroundColor: COLORS.ui.overlayBlack50,
    borderTopWidth: 1,
    borderTopColor: COLORS.border.default,
  },
  reviewTitle: {
    color: COLORS.text.primary,
    fontWeight: '900',
    fontSize: TYPOGRAPHY.sizes.h3,
    textAlign: 'center',
  },
  reviewBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 22,
    textAlign: 'center',
  },
  reviewRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  reviewBtn: {
    flex: 1,
    minHeight: 54,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  retakeBtn: {
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
  },
  addBtn: {
    backgroundColor: COLORS.brand.gold,
  },
  finishBtn: {
    backgroundColor: COLORS.brand.green,
    width: '100%',
  },
  retakeText: {
    color: COLORS.text.primary,
    fontWeight: '800',
    fontSize: TYPOGRAPHY.sizes.small,
  },
  addText: {
    color: COLORS.text.inverse,
    fontWeight: '900',
    fontSize: TYPOGRAPHY.sizes.small,
  },
  finishText: {
    color: COLORS.text.inverse,
    fontWeight: '900',
    fontSize: TYPOGRAPHY.sizes.small,
    textAlign: 'center',
  },
});
