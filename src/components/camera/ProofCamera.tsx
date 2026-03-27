import { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { X, FlipHorizontal, Grid3X3 } from 'lucide-react-native';
import { useProofStore } from '@/store/proofStore';
import { WatermarkOverlay } from './WatermarkOverlay';
import { ShutterButton } from './ShutterButton';
import { COLORS, TYPOGRAPHY, SPACING } from '@/constants/tokens';

const MIN_SESSION_MINUTES = 45;
const MAX_VIDEO_SECONDS = 5;

interface CameraCoords {
  latitude: number;
  longitude: number;
}

export function ProofCamera() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<'front' | 'back'>('back');
  const [isRecording, setIsRecording] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [coords, setCoords] = useState<CameraCoords>({ latitude: 0, longitude: 0 });
  const [elapsedMs, setElapsedMs] = useState(0);

  const cameraRef = useRef<CameraView>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { cameraSessionToken, sessionStartedAt, activeSessionChallengeId } = useProofStore();

  // Calculate session elapsed time
  useEffect(() => {
    if (!sessionStartedAt) return;
    timerRef.current = setInterval(() => {
      setElapsedMs(Date.now() - sessionStartedAt.getTime());
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [sessionStartedAt]);

  // Get current GPS coords for watermark
  useEffect(() => {
    let cancelled = false;
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).then((loc) => {
      if (!cancelled) {
        setCoords({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const sessionMinutes = elapsedMs / 60_000;
  const isSessionReady = sessionMinutes >= MIN_SESSION_MINUTES;
  const remainingReadySeconds = isSessionReady
    ? 0
    : Math.ceil((MIN_SESSION_MINUTES * 60_000 - elapsedMs) / 1000);

  const handleClose = useCallback(() => {
    if (isRecording) return;
    router.back();
  }, [isRecording, router]);

  const startRecording = useCallback(async () => {
    if (!cameraRef.current || isRecording || !cameraSessionToken) return;

    setIsRecording(true);
    try {
      const result = await cameraRef.current.recordAsync({
        maxDuration: MAX_VIDEO_SECONDS,
      });
      setIsRecording(false);
      if (result?.uri) {
        router.replace({
          pathname: '/(tabs)',
          params: { pendingVideoUri: result.uri, challengeId: activeSessionChallengeId ?? '' },
        });
      }
    } catch {
      setIsRecording(false);
      Alert.alert('Recording failed', 'Please try again.');
    }
  }, [cameraRef, isRecording, cameraSessionToken, router, activeSessionChallengeId]);

  // Format session elapsed time for top-right display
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
        <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
          <Text style={styles.permBtnText}>Grant Access</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Layer 1: Camera */}
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing={facing} mode="video" />

      {/* Scanner line effect */}
      <View style={styles.scannerLine} pointerEvents="none" />

      {/* Layer 2: Watermark */}
      <WatermarkOverlay
        challengeName="Rec North"
        latitude={coords.latitude}
        longitude={coords.longitude}
      />

      {/* Layer 3: UI Overlay */}
      <View style={styles.uiOverlay}>
        {/* TOP BAR */}
        <View style={styles.topBar}>
          <View style={styles.topLeft}>
            {/* REC indicator */}
            {isRecording && (
              <View style={styles.recRow}>
                <View style={styles.recDot} />
                <Text style={styles.recText}>REC</Text>
              </View>
            )}
            {/* Watermark info pill */}
            <View style={styles.infoPill}>
              <Text style={styles.infoText}>
                Rec North •{' '}
                {new Date().toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true,
                })}
              </Text>
              <Text style={styles.infoText}>
                Lat {coords.latitude.toFixed(4)}, Long {coords.longitude.toFixed(4)}
              </Text>
            </View>
          </View>

          <View style={styles.topRight}>
            {/* Session timer */}
            <Text style={styles.sessionTimer}>{formatElapsed(elapsedMs)}</Text>
            {/* Close button */}
            <TouchableOpacity style={styles.closeBtn} onPress={handleClose} disabled={isRecording}>
              <X color={COLORS.text.primary} size={22} strokeWidth={2} />
            </TouchableOpacity>
          </View>
        </View>

        {/* CENTER: Brutalist hero text + viewfinder brackets */}
        <View style={styles.centerOverlay} pointerEvents="none">
          {/* Viewfinder corner brackets */}
          <View style={styles.viewfinder}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
          </View>
          {/* Hero text */}
          <View style={styles.heroTextContainer}>
            <Text style={styles.heroText}>{'LIVE OR IT\nDIDN\u2019T\nHAPPEN'}</Text>
          </View>
        </View>

        {/* SIDE CONTROLS (right side) */}
        <View style={styles.sideControls}>
          <TouchableOpacity
            style={styles.sideBtn}
            onPress={() => setFacing((f) => (f === 'back' ? 'front' : 'back'))}
          >
            <FlipHorizontal color={COLORS.brand.gold} size={22} strokeWidth={1.5} />
            <Text style={styles.sideBtnLabel}>Flip</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.sideBtn} onPress={() => setShowGrid((g) => !g)}>
            <Grid3X3
              color={showGrid ? COLORS.brand.gold : COLORS.text.muted}
              size={22}
              strokeWidth={1.5}
            />
            <Text style={styles.sideBtnLabel}>Grid</Text>
          </TouchableOpacity>
        </View>

        {/* BOTTOM BAR */}
        <View style={styles.bottomBar}>
          {/* Camera meta labels */}
          <View style={styles.cameraMetaRow}>
            <Text style={[styles.cameraMetaText, styles.cameraMetaGold]}>ISO 400</Text>
            <Text style={styles.cameraMetaText}>1/125</Text>
            <Text style={styles.cameraMetaText}>f 2.8</Text>
            <Text style={styles.cameraMetaText}>4K 60</Text>
          </View>

          {/* Shutter button */}
          <ShutterButton
            isReady={isSessionReady}
            isRecording={isRecording}
            remainingReadySeconds={remainingReadySeconds}
            onPress={startRecording}
          />

          {/* Spacer for symmetry */}
          <View style={styles.bottomSpacer} />
        </View>
      </View>

      {/* Grid overlay */}
      {showGrid && <GridOverlay />}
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
  line: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.15)' },
  h1: { left: 0, right: 0, top: '33.3%', height: 1 },
  h2: { left: 0, right: 0, top: '66.6%', height: 1 },
  v1: { top: 0, bottom: 0, left: '33.3%', width: 1 },
  v2: { top: 0, bottom: 0, left: '66.6%', width: 1 },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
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
    backgroundColor: 'transparent',
    // Gradient effect simulated via opacity — actual gradient needs LinearGradient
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
    backgroundColor: 'rgba(0,0,0,0.45)',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(22,27,34,0.8)',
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
    gap: SPACING.sm,
  },
  sessionTimer: {
    fontFamily: TYPOGRAPHY.fonts.mono,
    fontSize: TYPOGRAPHY.sizes.small,
    color: COLORS.text.secondary,
    letterSpacing: 1,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.45)',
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
  heroTextContainer: {
    transform: [{ rotate: '-5deg' }],
  },
  heroText: {
    fontSize: 52,
    fontWeight: '900',
    color: COLORS.brand.red,
    letterSpacing: -2,
    lineHeight: 48,
    textAlign: 'center',
    textShadowColor: 'rgba(255,77,77,0.4)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
    textTransform: 'uppercase',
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
    backgroundColor: 'rgba(22,27,34,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    gap: 2,
  },
  sideBtnLabel: {
    fontSize: 8,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.4)',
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
    color: '#555',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  cameraMetaGold: {
    color: COLORS.brand.gold,
  },
  bottomSpacer: {
    height: SPACING.lg,
  },
});
