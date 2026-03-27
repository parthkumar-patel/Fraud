import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import MapboxGL from '@rnmapbox/maps';
import { ThemedText } from '@/components/ui/ThemedText';
import { COLORS, SPACING, RADIUS } from '@/constants/tokens';
import type { ActiveSession } from '@/hooks/useActiveSessions';

MapboxGL.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? '');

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

export function HeatMapCard({
  activeSessions,
  geofencePolygon,
  centerCoords = DEFAULT_CENTER,
}: HeatMapCardProps) {
  const activeCount = activeSessions.length;

  const dotScale = useSharedValue(1);
  dotScale.value = withRepeat(
    withSequence(withTiming(1.3, { duration: 800 }), withTiming(1, { duration: 800 })),
    -1,
    true,
  );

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
        <MapboxGL.MapView
          style={styles.map}
          styleURL="mapbox://styles/mapbox/dark-v11"
          scrollEnabled={false}
          zoomEnabled={false}
          rotateEnabled={false}
          pitchEnabled={false}
          attributionEnabled={false}
          logoEnabled={false}
        >
          <MapboxGL.Camera centerCoordinate={centerCoords} zoomLevel={15} animationMode="none" />

          {/* Geofence polygon */}
          {geofenceGeoJSON && (
            <MapboxGL.ShapeSource id="geofence" shape={geofenceGeoJSON}>
              <MapboxGL.LineLayer
                id="geofence-outline"
                style={{
                  lineColor: COLORS.brand.gold,
                  lineWidth: 2,
                  lineOpacity: 0.9,
                }}
              />
              <MapboxGL.FillLayer
                id="geofence-fill"
                style={{
                  fillColor: COLORS.brand.gold,
                  fillOpacity: 0.08,
                }}
              />
            </MapboxGL.ShapeSource>
          )}

          {/* Active session dots */}
          {activeSessions
            .filter((s) => s.gps_lat_entry !== null && s.gps_lng_entry !== null)
            .map((session) => (
              <MapboxGL.PointAnnotation
                key={session.id}
                id={`dot-${session.id}`}
                coordinate={[session.gps_lng_entry ?? 0, session.gps_lat_entry ?? 0]}
              >
                <View style={styles.liveDot} />
              </MapboxGL.PointAnnotation>
            ))}
        </MapboxGL.MapView>

        {/* Gradient overlay at bottom */}
        <View style={styles.mapGradientOverlay} pointerEvents="none" />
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
    borderColor: 'rgba(255,255,255,0.05)',
  },
  map: {
    flex: 1,
  },
  mapGradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 40,
    backgroundColor: 'transparent',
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
