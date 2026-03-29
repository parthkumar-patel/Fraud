import { useEffect, useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import { Alert, Image, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ArrowRight,
  Layers3,
  MapPinned,
  PencilLine,
  RotateCcw,
  Undo2,
} from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useAuthStore } from '@/store/authStore';
import { useChallengeCreationStore } from '@/store/challengeCreationStore';

type LngLat = [number, number];
type PolygonGeometry = {
  type: 'Polygon';
  coordinates: number[][][];
};

type MapboxModule = {
  setAccessToken: (token: string) => void;
  MapView: ComponentType<Record<string, unknown>>;
  Camera: ComponentType<Record<string, unknown>>;
  ShapeSource: ComponentType<Record<string, unknown>>;
  LineLayer: ComponentType<Record<string, unknown>>;
  FillLayer: ComponentType<Record<string, unknown>>;
  PointAnnotation: ComponentType<Record<string, unknown>>;
};

const REC_NORTH_CENTER: LngLat = [-123.249, 49.261];
const REC_NORTH_POLYGON: LngLat[] = [
  [-123.2502, 49.2616],
  [-123.2484, 49.2614],
  [-123.2481, 49.2604],
  [-123.2499, 49.2602],
];

const BUFFER_OUTLINE_STYLE = {
  lineColor: COLORS.brand.gold,
  lineOpacity: 0.35,
  lineDasharray: [2, 2],
  lineWidth: 2,
};

const BUFFER_FILL_STYLE = {
  fillColor: COLORS.brand.gold,
  fillOpacity: 0.06,
};

const DRAFT_OUTLINE_STYLE = {
  lineColor: COLORS.brand.gold,
  lineWidth: 3,
  lineOpacity: 0.95,
  lineDasharray: [3, 2],
};

const DRAFT_FILL_STYLE = {
  fillColor: COLORS.brand.gold,
  fillOpacity: 0.18,
};

function toPolygon(points: LngLat[]): PolygonGeometry | null {
  if (points.length < 3) return null;
  const firstPoint = points[0];
  if (!firstPoint) return null;
  return {
    type: 'Polygon',
    coordinates: [[...points, firstPoint]],
  };
}

function centroid(points: LngLat[]): LngLat {
  const [lngTotal, latTotal] = points.reduce(
    (acc, point) => [acc[0] + point[0], acc[1] + point[1]],
    [0, 0],
  );
  return [lngTotal / points.length, latTotal / points.length];
}

function scalePolygon(points: LngLat[], scale: number): PolygonGeometry | null {
  if (points.length < 3) return null;
  const [centerLng, centerLat] = centroid(points);
  const firstPoint = points[0];
  if (!firstPoint) return null;
  return {
    type: 'Polygon',
    coordinates: [
      [
        ...points.map(
          ([lng, lat]) =>
            [
              centerLng + (lng - centerLng) * scale,
              centerLat + (lat - centerLat) * scale,
            ] satisfies LngLat,
        ),
        [
          centerLng + (firstPoint[0] - centerLng) * scale,
          centerLat + (firstPoint[1] - centerLat) * scale,
        ],
      ],
    ],
  };
}

function readCoordinatesFromEvent(event: unknown): LngLat | null {
  if (!event || typeof event !== 'object') return null;
  const geometry = (event as { geometry?: { coordinates?: unknown } }).geometry;
  const coordinates = geometry?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) return null;
  const [lng, lat] = coordinates;
  if (typeof lng !== 'number' || typeof lat !== 'number') return null;
  return [lng, lat];
}

function isPolygonLargeEnough(points: LngLat[]) {
  if (points.length < 3) return false;
  const lngs = points.map(([lng]) => lng);
  const lats = points.map(([, lat]) => lat);
  const lngSpan = Math.max(...lngs) - Math.min(...lngs);
  const latSpan = Math.max(...lats) - Math.min(...lats);
  return lngSpan > 0.00015 && latSpan > 0.00015;
}

function getStoredPoints(raw: unknown): LngLat[] {
  if (!raw || typeof raw !== 'object') return [];
  const coordinates = (raw as { coordinates?: unknown }).coordinates;
  if (!Array.isArray(coordinates) || !Array.isArray(coordinates[0])) return [];
  const ring = coordinates[0] as unknown[];
  return ring.flatMap((point, index): LngLat[] => {
    if (!Array.isArray(point) || point.length < 2) return [];
    if (index === ring.length - 1) return [];
    const [lng, lat] = point;
    if (typeof lng !== 'number' || typeof lat !== 'number') return [];
    return [[lng, lat]];
  });
}

export default function CreateChallengeStep2Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { user } = useAuthStore();
  const draft = useChallengeCreationStore((state) => state.draft);
  const updateDraft = useChallengeCreationStore((state) => state.updateDraft);

  const [drawMode, setDrawMode] = useState(true);
  const [cameraVersion, setCameraVersion] = useState(0);
  const [points, setPoints] = useState<LngLat[]>(() => getStoredPoints(draft.geofencePolygon));

  const avatarUrl = user?.user_metadata?.['avatar_url'];
  const userInitial = (user?.email ?? 'U').charAt(0).toUpperCase();

  useEffect(() => {
    if (points.length < 3) return;
    updateDraft({
      geofencePolygon: toPolygon(points),
      geofenceName: draft.geofenceName ?? 'Custom Gym',
    });
  }, [draft.geofenceName, points, updateDraft]);

  const mapboxGL = useMemo(() => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const module = require('@rnmapbox/maps') as { default: MapboxModule };
      const loaded = module.default;
      loaded.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? '');
      return loaded;
    } catch {
      return null;
    }
  }, []);

  const polygon = toPolygon(points);
  const bufferPolygon = scalePolygon(points, 1.12);
  const MapView = mapboxGL?.MapView;
  const Camera = mapboxGL?.Camera;
  const ShapeSource = mapboxGL?.ShapeSource;
  const LineLayer = mapboxGL?.LineLayer;
  const FillLayer = mapboxGL?.FillLayer;
  const PointAnnotation = mapboxGL?.PointAnnotation;

  const canContinue = points.length >= 3 && isPolygonLargeEnough(points);

  function goBack() {
    router.back();
  }

  function applyRecNorthPreset() {
    setPoints(REC_NORTH_POLYGON);
    updateDraft({
      geofenceName: 'Rec North',
      geofencePolygon: toPolygon(REC_NORTH_POLYGON),
      geofenceRadiusM: 100,
      geofenceBufferM: 15,
    });
    setCameraVersion((value) => value + 1);
  }

  function handleMapPress(event: unknown) {
    if (!drawMode) return;
    const coordinate = readCoordinatesFromEvent(event);
    if (!coordinate) return;
    setPoints((current) => [...current, coordinate]);
  }

  function undoPoint() {
    setPoints((current) => current.slice(0, -1));
  }

  function resetShape() {
    setPoints([]);
    updateDraft({
      geofencePolygon: null,
      geofenceName: draft.geofenceName,
    });
  }

  function continueToNext() {
    if (!canContinue) return;
    Alert.alert(
      'Geofence saved',
      'Step 2 is live and your polygon draft is preserved. Tax presets and launch are the next sprint slice in this sequence.',
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: tabBarHeight }]}>
      <View style={styles.appBar}>
        <View style={styles.appBarLeft}>
          <HapticPressable accessibilityLabel="Back to step 1" onPress={goBack}>
            <ArrowLeft color={COLORS.text.secondary} size={24} strokeWidth={1.8} />
          </HapticPressable>
          <Text style={styles.wordmark}>FRAUD</Text>
        </View>
        <View style={styles.avatarContainer}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Text style={styles.avatarInitial}>{userInitial}</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.mapStage}>
        {MapView && Camera && ShapeSource && LineLayer && FillLayer && PointAnnotation ? (
          <MapView
            style={StyleSheet.absoluteFill}
            styleURL="mapbox://styles/mapbox/dark-v11"
            scrollEnabled
            zoomEnabled
            rotateEnabled={false}
            pitchEnabled={false}
            attributionEnabled={false}
            logoEnabled={false}
            onPress={handleMapPress}
          >
            <Camera
              key={`creation-map-${cameraVersion}`}
              centerCoordinate={REC_NORTH_CENTER}
              zoomLevel={15.1}
              animationDuration={450}
              animationMode="flyTo"
            />
            {bufferPolygon ? (
              <ShapeSource
                id="buffer-zone"
                shape={{ type: 'Feature', geometry: bufferPolygon, properties: {} }}
              >
                <LineLayer id="buffer-outline" style={BUFFER_OUTLINE_STYLE} />
                <FillLayer id="buffer-fill" style={BUFFER_FILL_STYLE} />
              </ShapeSource>
            ) : null}
            {polygon ? (
              <ShapeSource
                id="draft-zone"
                shape={{ type: 'Feature', geometry: polygon, properties: {} }}
              >
                <LineLayer id="draft-outline" style={DRAFT_OUTLINE_STYLE} />
                <FillLayer id="draft-fill" style={DRAFT_FILL_STYLE} />
              </ShapeSource>
            ) : null}
            {points.map((point, index) => (
              <PointAnnotation
                key={`${point[0]}-${point[1]}-${index}`}
                id={`vertex-${index}`}
                coordinate={point}
              >
                <View style={styles.vertexDot} />
              </PointAnnotation>
            ))}
          </MapView>
        ) : (
          <View style={styles.mapFallback}>
            <Text style={styles.mapFallbackText}>
              The interactive map needs a development build. Step 2 still preserves the draft rules
              and preset flow.
            </Text>
          </View>
        )}

        <View style={styles.mapGradient} pointerEvents="none" />

        <View style={styles.topOverlay} pointerEvents="box-none">
          <View style={styles.stepChip}>
            <View style={styles.stepDot} />
            <Text style={styles.stepChipText}>Step 2: Location</Text>
          </View>
          <Text style={styles.title}>Draw your geofence</Text>
          <Text style={styles.sub}>Define the perimeter of your gym playground.</Text>
        </View>

        <View style={styles.controlsColumn} pointerEvents="box-none">
          <HapticPressable
            style={styles.floatingControl}
            feedbackType="light"
            onPress={() => setCameraVersion((value) => value + 1)}
          >
            <MapPinned color={COLORS.text.primary} size={20} strokeWidth={1.8} />
          </HapticPressable>
          <HapticPressable
            style={[styles.floatingControl, drawMode && styles.floatingControlActive]}
            feedbackType="light"
            onPress={() => setDrawMode((value) => !value)}
          >
            <PencilLine
              color={drawMode ? COLORS.text.inverse : COLORS.text.primary}
              size={20}
              strokeWidth={1.8}
            />
          </HapticPressable>
          <HapticPressable
            style={styles.floatingControl}
            feedbackType="light"
            onPress={applyRecNorthPreset}
          >
            <Layers3 color={COLORS.text.primary} size={20} strokeWidth={1.8} />
          </HapticPressable>
        </View>

        <View style={styles.bottomOverlay}>
          <HapticPressable style={styles.presetBtn} onPress={applyRecNorthPreset}>
            <MapPinned color={COLORS.text.inverse} size={18} strokeWidth={1.8} />
            <Text style={styles.presetBtnText}>Add Rec North preset</Text>
          </HapticPressable>

          <View style={styles.rulesCard}>
            <View style={styles.rulesHeader}>
              <Text style={styles.rulesTitle}>Validation Rules</Text>
              <Text style={styles.rulesMeta}>Automatic detection</Text>
            </View>
            <View style={styles.ruleRow}>
              <Text style={styles.ruleLabel}>Min. stay duration</Text>
              <Text style={styles.ruleValue}>{draft.minSessionMinutes} MIN</Text>
            </View>
            <View style={styles.ruleRow}>
              <Text style={styles.ruleLabel}>Buffer zone</Text>
              <Text style={styles.ruleValue}>{draft.geofenceBufferM} METERS</Text>
            </View>
            <View style={styles.ruleRow}>
              <Text style={styles.ruleLabel}>Vertices placed</Text>
              <Text style={styles.ruleValue}>{points.length}</Text>
            </View>
            <View style={styles.ruleActions}>
              <HapticPressable
                style={styles.ruleActionBtn}
                onPress={undoPoint}
                disabled={points.length === 0}
              >
                <Undo2 color={COLORS.text.primary} size={16} strokeWidth={2} />
                <Text style={styles.ruleActionText}>Undo</Text>
              </HapticPressable>
              <HapticPressable
                style={styles.ruleActionBtn}
                onPress={resetShape}
                disabled={points.length === 0}
              >
                <RotateCcw color={COLORS.text.primary} size={16} strokeWidth={2} />
                <Text style={styles.ruleActionText}>Reset</Text>
              </HapticPressable>
            </View>
          </View>

          <HapticPressable
            style={[styles.nextBtn, !canContinue && styles.nextBtnDisabled]}
            onPress={continueToNext}
            disabled={!canContinue}
          >
            <Text style={styles.nextBtnText}>Next Step</Text>
            <ArrowRight color={COLORS.text.inverse} size={18} strokeWidth={2.4} />
          </HapticPressable>
        </View>
      </View>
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
    borderBottomWidth: 1,
    borderBottomColor: COLORS.bg.secondary,
    backgroundColor: COLORS.bg.primary,
  },
  appBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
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
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.brand.gold,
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
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  mapStage: {
    flex: 1,
    position: 'relative',
    backgroundColor: COLORS.bg.primary,
  },
  mapFallback: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    backgroundColor: COLORS.bg.elevated,
  },
  mapFallbackText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    textAlign: 'center',
    lineHeight: 22,
  },
  mapGradient: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.ui.transparent,
  },
  topOverlay: {
    position: 'absolute',
    top: SPACING.xl,
    left: SPACING.lg,
    right: SPACING.lg,
    gap: 8,
  },
  stepChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayBlue40,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.brand.gold,
  },
  stepChipText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.6,
  },
  title: {
    color: COLORS.text.primary,
    fontSize: 32,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: -1,
  },
  sub: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    maxWidth: 260,
  },
  controlsColumn: {
    position: 'absolute',
    right: SPACING.lg,
    top: '38%',
    gap: SPACING.sm,
  },
  floatingControl: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayBlack60,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingControlActive: {
    backgroundColor: COLORS.brand.gold,
    borderColor: COLORS.brand.gold,
  },
  vertexDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.brand.gold,
    borderWidth: 2,
    borderColor: COLORS.bg.primary,
    shadowColor: COLORS.brand.gold,
    shadowOpacity: 0.8,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  bottomOverlay: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    bottom: SPACING.lg,
    gap: SPACING.md,
  },
  presetBtn: {
    height: 56,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: SPACING.sm,
    shadowColor: COLORS.brand.gold,
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  presetBtnText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  rulesCard: {
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.ui.overlayBlack60,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  rulesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rulesTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  rulesMeta: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  ruleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.ui.overlayWhite05,
  },
  ruleLabel: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
  },
  ruleValue: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  ruleActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  ruleActionBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayWhite05,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  ruleActionText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  nextBtn: {
    minHeight: 58,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  nextBtnDisabled: {
    opacity: 0.45,
  },
  nextBtnText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
});
