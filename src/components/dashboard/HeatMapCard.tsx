import { useEffect, useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { ThemedText } from '@/components/ui/ThemedText';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, SPACING, RADIUS } from '@/constants/tokens';
import type { ActiveSession } from '@/hooks/useActiveSessions';

type MapboxModule = {
  setAccessToken: (token: string) => void;
  MapView: ComponentType<Record<string, unknown>>;
  Camera: ComponentType<Record<string, unknown>>;
  ShapeSource: ComponentType<Record<string, unknown>>;
  LineLayer: ComponentType<Record<string, unknown>>;
  FillLayer: ComponentType<Record<string, unknown>>;
  PointAnnotation: ComponentType<Record<string, unknown>>;
};

interface GeofencePolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

interface HeatMapCardProps {
  activeSessions: ActiveSession[];
  geofencePolygon?: GeofencePolygon | null;
  centerCoords?: [number, number];
}

const DEFAULT_CENTER: [number, number] = [-123.249, 49.261]; // UBC Rec North
const GEOFENCE_OUTLINE_STYLE = {
  lineColor: COLORS.brand.gold,
  lineWidth: 2,
  lineOpacity: 0.9,
};
const GEOFENCE_FILL_STYLE = {
  fillColor: COLORS.brand.gold,
  fillOpacity: 0.08,
};

export function HeatMapCard({
  activeSessions,
  geofencePolygon,
  centerCoords = DEFAULT_CENTER,
}: HeatMapCardProps) {
  const activeCount = activeSessions.length;
  const [cameraVersion, setCameraVersion] = useState(0);
  const mapboxGL = useMemo(() => {
    try {
      // Avoid async module loading in Expo Go (can fail with unknown module IDs).
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const module = require('@rnmapbox/maps') as { default: MapboxModule };
      const loaded = module.default;
      loaded.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? '');
      return loaded;
    } catch {
      return null;
    }
  }, []);

  const dotScale = useSharedValue(1);
  useEffect(() => {
    dotScale.value = withRepeat(
      withSequence(withTiming(1.3, { duration: 800 }), withTiming(1, { duration: 800 })),
      -1,
      true,
    );
  }, [dotScale]);

  const dotAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: dotScale.value }],
  }));

  const geofenceGeoJSON: GeoJSON.Feature<GeoJSON.Polygon> | null = geofencePolygon
    ? {
        type: 'Feature',
        geometry: geofencePolygon,
        properties: {},
      }
    : null;
  const MapView = mapboxGL?.MapView;
  const Camera = mapboxGL?.Camera;
  const ShapeSource = mapboxGL?.ShapeSource;
  const LineLayer = mapboxGL?.LineLayer;
  const FillLayer = mapboxGL?.FillLayer;
  const PointAnnotation = mapboxGL?.PointAnnotation;

  return (
    <View style={styles.container}>
      {/* Section header */}
      <View style={styles.header}>
        <ThemedText variant="small" caps style={styles.sectionTitle}>
          Live Pack Heat Map
        </ThemedText>
        <View style={styles.activePill}>
          <Animated.View style={[styles.activeDot, dotAnimStyle]} />
          <ThemedText variant="micro" color={COLORS.brand.green} style={styles.activeText}>
            {activeCount} Active Now
          </ThemedText>
        </View>
      </View>

      {/* Map */}
      <View style={styles.mapContainer}>
        {MapView && Camera && ShapeSource && LineLayer && FillLayer && PointAnnotation ? (
          <MapView
            style={styles.map}
            styleURL="mapbox://styles/mapbox/dark-v11"
            scrollEnabled
            zoomEnabled
            rotateEnabled={false}
            pitchEnabled={false}
            attributionEnabled={false}
            logoEnabled={false}
          >
            <Camera
              key={`camera-${cameraVersion}`}
              centerCoordinate={centerCoords}
              zoomLevel={15}
              animationDuration={450}
              animationMode="flyTo"
            />

            {/* Geofence polygon */}
            {geofenceGeoJSON && (
              <ShapeSource id="geofence" shape={geofenceGeoJSON}>
                <LineLayer id="geofence-outline" style={GEOFENCE_OUTLINE_STYLE} />
                <FillLayer id="geofence-fill" style={GEOFENCE_FILL_STYLE} />
              </ShapeSource>
            )}

            {/* Active session dots */}
            {activeSessions
              .filter((s) => s.entry_lat !== null && s.entry_lng !== null)
              .map((session) => (
                <PointAnnotation
                  key={session.id}
                  id={`dot-${session.id}`}
                  coordinate={[session.entry_lng ?? 0, session.entry_lat ?? 0]}
                >
                  <View style={styles.liveDot} />
                </PointAnnotation>
              ))}
          </MapView>
        ) : (
          <View style={styles.mapUnavailable}>
            <ThemedText
              variant="small"
              color={COLORS.text.secondary}
              style={styles.mapUnavailableText}
            >
              Live map requires a development build. Using preview mode in Expo Go.
            </ThemedText>
          </View>
        )}

        {/* Gradient overlay at bottom */}
        <View style={styles.mapGradientOverlay} pointerEvents="none" />

        <View style={styles.mapHint} pointerEvents="none">
          <Text style={styles.mapHintText}>Drag to inspect the zone. Pinch to zoom teammates.</Text>
        </View>

        <HapticPressable
          accessibilityLabel="Recenter map"
          feedbackType="light"
          style={styles.recenterBtn}
          onPress={() => setCameraVersion((curr) => curr + 1)}
        >
          <Text style={styles.recenterBtnText}>Recenter</Text>
        </HapticPressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.xs,
  },
  sectionTitle: {
    color: COLORS.text.primary,
    fontWeight: '700',
    letterSpacing: 2,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.brand.green,
  },
  activeText: {
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  mapContainer: {
    height: 180,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite05,
  },
  map: {
    flex: 1,
  },
  mapUnavailable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.bg.secondary,
  },
  mapUnavailableText: {
    textAlign: 'center',
  },
  mapGradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 40,
    backgroundColor: COLORS.ui.transparent,
  },
  mapHint: {
    position: 'absolute',
    left: SPACING.sm,
    right: 92,
    bottom: SPACING.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayBlack45,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
  },
  mapHintText: {
    color: COLORS.text.secondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  recenterBtn: {
    position: 'absolute',
    right: SPACING.sm,
    bottom: SPACING.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bg.primary,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
  },
  recenterBtnText: {
    color: COLORS.brand.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  liveDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.brand.green,
    borderWidth: 2,
    borderColor: COLORS.bg.primary,
    shadowColor: COLORS.brand.green,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
});
