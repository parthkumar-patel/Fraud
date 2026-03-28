import { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { X, FlipHorizontal, Grid3X3 } from 'lucide-react-native';
import { useProofStore } from '@/store/proofStore';
import { useAuthStore } from '@/store/authStore';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { ShutterButton } from './ShutterButton';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '@/constants/tokens';

const DEFAULT_MIN_SESSION_MINUTES = 45;
const TEST_MIN_SESSION_MINUTES = 1;
const TIME_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
};
/** Dark placeholder for local file previews */
const LOCAL_PREVIEW_BLURHASH = 'L23I?w00~qRjM{IUWBj[00%M{';

export function ProofCamera() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<'front' | 'back'>('back');
  const [showGrid, setShowGrid] = useState(false);
  const [nowTick, setNowTick] = useState(0);
  const [capturedPhotoUri, setCapturedPhotoUri] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
  const minSessionMinutes =
    user?.email?.toLowerCase() === 'test@ubc.ca'
      ? TEST_MIN_SESSION_MINUTES
      : DEFAULT_MIN_SESSION_MINUTES;

  useEffect(() => {
    if (!sessionStartedAt) {
      router.replace('/(modals)/workout-timer');
    }
  }, [sessionStartedAt, router]);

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
    Alert.alert('Photo added', 'Keep capturing or return to the timer when you are done.');
  }, [addPendingWorkoutPhoto, capturedPhotoUri, isSubmitting]);

  const finishWithCurrent = useCallback(() => {
    if (!capturedPhotoUri || isSubmitting || !sessionStartedAt || !isSessionReady) return;
    const takenAt = new Date().toISOString();
    const current = { uri: capturedPhotoUri, takenAt };
    const all = [...useProofStore.getState().pendingWorkoutPhotos, current];
    setIsSubmitting(true);
    finishWorkoutSession(all);
    setIsSubmitting(false);
    Alert.alert('Workout logged', 'Your session and proof photos are saved.', [
      { text: 'OK', onPress: () => router.replace('/(tabs)') },
    ]);
  }, [
    capturedPhotoUri,
    finishWorkoutSession,
    isSessionReady,
    isSubmitting,
    router,
    sessionStartedAt,
  ]);

  function formatElapsed(ms: number): string {
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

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

      <View style={styles.scannerLine} pointerEvents="none" />

      <View style={styles.uiOverlay}>
        <View style={styles.topBar}>
          <View style={styles.topLeft}>
            <View style={styles.recRow}>
              <View style={styles.recDot} />
              <Text style={styles.recText}>LIVE PROOF</Text>
            </View>
            <View style={styles.infoPill}>
              <Text style={styles.infoText}>
                Rec North • {new Date().toLocaleTimeString('en-US', TIME_FORMAT_OPTIONS)}
              </Text>
              <Text style={styles.infoText}>Location is embedded in proof metadata only</Text>
            </View>
          </View>

          <View style={styles.topRight}>
            <View style={styles.timerChip}>
              <Text style={styles.timerChipLabel}>Session</Text>
              <Text style={styles.sessionTimer}>{formatElapsed(elapsedMs)}</Text>
            </View>
            {pendingWorkoutPhotos.length > 0 ? (
              <View style={styles.queueChip}>
                <Text style={styles.queueChipText}>{pendingWorkoutPhotos.length} in queue</Text>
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

        <View style={styles.centerOverlay} pointerEvents="box-none">
          <View style={styles.viewfinder} pointerEvents="none">
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
          </View>
          <View style={styles.hintCard}>
            <Text style={styles.hintTitle}>Proof capture</Text>
            <Text style={styles.hintBody}>
              {isSessionReady
                ? 'Minimum time met. Add photos to your session or finish from here.'
                : `${Math.ceil(remainingReadySeconds / 60)}m left before you can end the workout.`}
            </Text>
            <Text style={styles.hintSub}>Use the timer screen for pause and full controls.</Text>
          </View>
        </View>

        <View style={styles.sideControls}>
          <HapticPressable
            accessibilityLabel="Flip camera"
            feedbackType="light"
            style={styles.sideBtn}
            onPress={() => setFacing((f) => (f === 'back' ? 'front' : 'back'))}
          >
            <FlipHorizontal color={COLORS.brand.gold} size={22} strokeWidth={1.5} />
            <Text style={styles.sideBtnLabel}>Flip</Text>
          </HapticPressable>
          <HapticPressable
            accessibilityLabel="Toggle grid overlay"
            feedbackType="light"
            style={styles.sideBtn}
            onPress={() => setShowGrid((g) => !g)}
          >
            <Grid3X3
              color={showGrid ? COLORS.brand.gold : COLORS.text.muted}
              size={22}
              strokeWidth={1.5}
            />
            <Text style={styles.sideBtnLabel}>Grid</Text>
          </HapticPressable>
        </View>

        <View style={styles.bottomBar}>
          <View style={styles.cameraMetaRow}>
            <Text style={[styles.cameraMetaText, styles.cameraMetaGold]}>PROOF</Text>
            <Text style={styles.cameraMetaText}>STILL</Text>
            <Text style={styles.cameraMetaText}>GEOFENCED</Text>
          </View>

          <ShutterButton
            isReady={isSessionReady}
            isRecording={false}
            remainingReadySeconds={remainingReadySeconds}
            onPress={captureAnytimePhoto}
          />

          <View style={styles.bottomSpacer} />
        </View>
      </View>

      {showGrid && <GridOverlay />}

      {capturedPhotoUri ? (
        <View style={styles.reviewOverlay}>
          <Image
            source={{ uri: capturedPhotoUri }}
            style={styles.reviewImage}
            contentFit="cover"
            placeholder={{ blurhash: LOCAL_PREVIEW_BLURHASH }}
          />
          <View style={styles.reviewPanel}>
            <Text style={styles.reviewTitle}>Use this shot?</Text>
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
                <Text style={styles.addText}>Add to session</Text>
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
                  <Text style={styles.finishText}>Finish workout with this photo</Text>
                )}
              </HapticPressable>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function GridOverlay() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[gridStyles.line, gridStyles.h1]} />
      <View style={[gridStyles.line, gridStyles.h2]} />
      <View style={[gridStyles.line, gridStyles.v1]} />
      <View style={[gridStyles.line, gridStyles.v2]} />
    </View>
  );
}

const gridStyles = StyleSheet.create({
  line: { position: 'absolute', backgroundColor: COLORS.ui.overlayWhite15 },
  h1: { left: 0, right: 0, top: '33.3%', height: 1 },
  h2: { left: 0, right: 0, top: '66.6%', height: 1 },
  v1: { top: 0, bottom: 0, left: '33.3%', width: 1 },
  v2: { top: 0, bottom: 0, left: '66.6%', width: 1 },
});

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
  scannerLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 100,
    top: 0,
    zIndex: 1,
    backgroundColor: COLORS.ui.transparent,
  },
  uiOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 5,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: 60,
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
  },
  topLeft: {
    gap: 8,
    flex: 1,
  },
  recRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.brand.red,
  },
  recText: {
    fontFamily: TYPOGRAPHY.fonts.mono,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    color: COLORS.brand.red,
    letterSpacing: 4,
    textTransform: 'uppercase',
  },
  infoPill: {
    backgroundColor: COLORS.ui.overlayBlack45,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayBorderDark80,
    alignSelf: 'flex-start',
  },
  infoText: {
    fontFamily: TYPOGRAPHY.fonts.mono,
    fontSize: 10,
    color: COLORS.brand.gold,
    letterSpacing: 0.3,
    lineHeight: 16,
    textTransform: 'uppercase',
  },
  topRight: {
    alignItems: 'flex-end',
    gap: SPACING.xs,
  },
  timerChip: {
    backgroundColor: COLORS.ui.overlayBlack45,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
    alignItems: 'flex-end',
  },
  timerChipLabel: {
    fontSize: 9,
    color: COLORS.text.muted,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  sessionTimer: {
    fontFamily: TYPOGRAPHY.fonts.mono,
    fontSize: TYPOGRAPHY.sizes.small,
    color: COLORS.brand.gold,
    letterSpacing: 1,
    fontWeight: '800',
  },
  queueChip: {
    backgroundColor: COLORS.ui.overlayBlack45,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.brand.green,
  },
  queueChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.brand.green,
    letterSpacing: 0.5,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.ui.overlayBlack45,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
  },
  viewfinder: {
    width: 280,
    height: 280,
    position: 'absolute',
  },
  corner: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderColor: COLORS.brand.gold,
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 2, borderLeftWidth: 2 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 2, borderRightWidth: 2 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 2, borderLeftWidth: 2 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 2, borderRightWidth: 2 },
  hintCard: {
    width: '88%',
    maxWidth: 340,
    marginTop: 200,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
    backgroundColor: COLORS.ui.overlayBlack45,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.lg,
    gap: SPACING.sm,
  },
  hintTitle: {
    fontSize: TYPOGRAPHY.sizes.micro,
    color: COLORS.brand.gold,
    textTransform: 'uppercase',
    letterSpacing: 2,
    fontWeight: '800',
  },
  hintBody: {
    fontSize: TYPOGRAPHY.sizes.small,
    color: COLORS.text.secondary,
    lineHeight: 20,
  },
  hintSub: {
    fontSize: TYPOGRAPHY.sizes.micro,
    color: COLORS.text.muted,
    lineHeight: 16,
  },
  sideControls: {
    position: 'absolute',
    right: SPACING.md,
    top: '40%',
    gap: SPACING.md,
    transform: [{ translateY: -60 }],
    zIndex: 6,
  },
  sideBtn: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: COLORS.ui.overlayBorderDark80,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
    gap: 2,
  },
  sideBtnLabel: {
    fontSize: 8,
    fontWeight: '700',
    color: COLORS.ui.overlayWhite40,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  bottomBar: {
    paddingBottom: 60,
    paddingHorizontal: SPACING.md,
    gap: SPACING.lg,
    alignItems: 'center',
  },
  cameraMetaRow: {
    flexDirection: 'row',
    gap: SPACING.xl,
  },
  cameraMetaText: {
    fontFamily: TYPOGRAPHY.fonts.mono,
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.ui.neutralMid,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  cameraMetaGold: {
    color: COLORS.brand.gold,
  },
  bottomSpacer: {
    height: SPACING.lg,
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
    backgroundColor: COLORS.ui.overlayBlack45,
    borderTopWidth: 1,
    borderTopColor: COLORS.border.default,
  },
  reviewTitle: {
    color: COLORS.text.primary,
    fontWeight: '800',
    fontSize: TYPOGRAPHY.sizes.body,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  reviewRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  reviewBtn: {
    flex: 1,
    minHeight: 52,
    borderRadius: 12,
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
    flex: undefined,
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
