import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import type { ActiveSession } from '@/hooks/useActiveSessions';

interface GeofencePolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

interface HeatMapCardProps {
  activeSessions: ActiveSession[];
  geofencePolygon?: GeofencePolygon | null;
  centerCoords?: [number, number];
}

interface Bounds {
  minLng: number;
  maxLng: number;
  minLat: number;
  maxLat: number;
}

interface ProjectedPoint {
  id: string;
  x: number;
  y: number;
}

const DEFAULT_CENTER: [number, number] = [-123.249, 49.261];
const VIEWBOX_WIDTH = 320;
const VIEWBOX_HEIGHT = 180;

const BACKDROP_BLOCKS = [
  'M0 0 H118 L160 40 L122 84 H0 Z',
  'M135 12 H252 L272 54 L196 108 H112 L92 64 Z',
  'M230 68 H320 V180 H172 L158 128 Z',
  'M0 110 L88 86 L152 118 L164 180 H0 Z',
];

const BACKDROP_ROADS = [
  'M-8 40 C 38 14, 86 18, 138 42',
  'M56 -10 L128 70',
  'M116 0 L186 64',
  'M176 26 L248 96',
  'M234 44 L302 114',
  'M22 112 L102 78',
  'M80 136 L176 90',
  'M162 116 L256 74',
  'M0 146 C 56 124, 118 124, 182 138',
  'M138 178 C 190 146, 238 128, 334 118',
  'M18 86 L102 122',
  'M212 0 L186 180',
  'M274 24 L236 180',
];

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function hashString(input: string) {
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash * 31 + input.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function getPrimaryRing(geofencePolygon?: GeofencePolygon | null) {
  return geofencePolygon?.coordinates?.[0] ?? [];
}

function getBounds(
  activeSessions: ActiveSession[],
  geofencePolygon: GeofencePolygon | null | undefined,
  centerCoords: [number, number],
): Bounds {
  const coords: [number, number][] = [];

  for (const point of getPrimaryRing(geofencePolygon)) {
    if (Array.isArray(point) && point.length >= 2) {
      coords.push([point[0] ?? centerCoords[0], point[1] ?? centerCoords[1]]);
    }
  }

  for (const session of activeSessions) {
    if (session.entry_lng !== null && session.entry_lat !== null) {
      coords.push([session.entry_lng, session.entry_lat]);
    }
  }

  if (coords.length === 0) {
    const [lng, lat] = centerCoords;
    return {
      minLng: lng - 0.01,
      maxLng: lng + 0.01,
      minLat: lat - 0.008,
      maxLat: lat + 0.008,
    };
  }

  const lngs = coords.map(([lng]) => lng);
  const lats = coords.map(([, lat]) => lat);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const lngSpan = Math.max(maxLng - minLng, 0.008);
  const latSpan = Math.max(maxLat - minLat, 0.006);
  const lngPad = lngSpan * 0.24;
  const latPad = latSpan * 0.24;

  return {
    minLng: minLng - lngPad,
    maxLng: maxLng + lngPad,
    minLat: minLat - latPad,
    maxLat: maxLat + latPad,
  };
}

function projectCoordinate(lng: number, lat: number, bounds: Bounds) {
  const xRatio = (lng - bounds.minLng) / Math.max(bounds.maxLng - bounds.minLng, 0.000001);
  const yRatio = (lat - bounds.minLat) / Math.max(bounds.maxLat - bounds.minLat, 0.000001);

  return {
    x: clamp(xRatio * VIEWBOX_WIDTH, 20, VIEWBOX_WIDTH - 20),
    y: clamp(VIEWBOX_HEIGHT - yRatio * VIEWBOX_HEIGHT, 20, VIEWBOX_HEIGHT - 20),
  };
}

function fallbackPoint(sessionId: string, index: number, total: number): ProjectedPoint {
  const hash = hashString(sessionId);
  const columns = total >= 4 ? 3 : Math.max(1, total);
  const col = index % columns;
  const row = Math.floor(index / columns);
  const baseX = 78 + col * 72;
  const baseY = 62 + row * 40;
  const jitterX = (hash % 17) - 8;
  const jitterY = ((hash >> 5) % 15) - 7;

  return {
    id: sessionId,
    x: clamp(baseX + jitterX, 32, VIEWBOX_WIDTH - 32),
    y: clamp(baseY + jitterY, 38, VIEWBOX_HEIGHT - 26),
  };
}

function buildPolygonPath(
  geofencePolygon: GeofencePolygon | null | undefined,
  bounds: Bounds,
): string | null {
  const ring = getPrimaryRing(geofencePolygon);
  if (ring.length < 3) return null;

  const projected = ring
    .map((point) => {
      if (!Array.isArray(point) || point.length < 2) return null;
      return projectCoordinate(point[0] ?? 0, point[1] ?? 0, bounds);
    })
    .filter((point): point is { x: number; y: number } => point !== null);

  if (projected.length < 3) return null;

  return projected
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .concat('Z')
    .join(' ');
}

export function HeatMapCard({
  activeSessions,
  geofencePolygon,
  centerCoords = DEFAULT_CENTER,
}: HeatMapCardProps) {
  const activeCount = activeSessions.length;

  const bounds = useMemo(
    () => getBounds(activeSessions, geofencePolygon, centerCoords),
    [activeSessions, centerCoords, geofencePolygon],
  );

  const geofencePath = useMemo(
    () => buildPolygonPath(geofencePolygon, bounds),
    [bounds, geofencePolygon],
  );

  const markers = useMemo<ProjectedPoint[]>(
    () =>
      activeSessions.map((session, index) => {
        if (session.entry_lng !== null && session.entry_lat !== null) {
          return {
            id: session.id,
            ...projectCoordinate(session.entry_lng, session.entry_lat, bounds),
          };
        }

        return fallbackPoint(session.id, index, activeSessions.length);
      }),
    [activeSessions, bounds],
  );

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.liveDot} />
          <Text style={styles.headerLabel}>Live Pack Activity</Text>
        </View>
        <Text style={styles.headerCount}>{activeCount} Active Now</Text>
      </View>

      <View style={styles.mapStage}>
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
          preserveAspectRatio="xMidYMid slice"
        >
          <Defs>
            <LinearGradient id="activitySurface" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={COLORS.text.muted} stopOpacity="0.94" />
              <Stop offset="100%" stopColor={COLORS.text.secondary} stopOpacity="0.72" />
            </LinearGradient>
            <LinearGradient id="surfaceFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={COLORS.ui.overlayBlack50} stopOpacity="0.28" />
              <Stop offset="100%" stopColor={COLORS.ui.overlayBlack60} stopOpacity="0.42" />
            </LinearGradient>
          </Defs>

          <Rect width={VIEWBOX_WIDTH} height={VIEWBOX_HEIGHT} fill="url(#activitySurface)" />

          {BACKDROP_BLOCKS.map((d) => (
            <Path key={d} d={d} fill={COLORS.ui.overlayBlack45} opacity={0.18} />
          ))}

          {BACKDROP_ROADS.map((d, index) => (
            <Path
              key={`${d}-${index}`}
              d={d}
              fill="none"
              stroke={index % 3 === 0 ? COLORS.ui.overlayWhite15 : COLORS.ui.overlayWhite10}
              strokeWidth={index % 4 === 0 ? 2.4 : 1.2}
              strokeLinecap="round"
              opacity={index % 2 === 0 ? 0.9 : 0.72}
            />
          ))}

          {geofencePath ? (
            <>
              <Path d={geofencePath} fill={COLORS.brand.greenGlow} opacity={0.16} />
              <Path
                d={geofencePath}
                fill="none"
                stroke={COLORS.brand.green}
                strokeWidth={1.6}
                strokeOpacity={0.28}
              />
            </>
          ) : null}

          <Rect width={VIEWBOX_WIDTH} height={VIEWBOX_HEIGHT} fill="url(#surfaceFade)" />

          {markers.map((marker) => (
            <Circle
              key={`${marker.id}-glow`}
              cx={marker.x}
              cy={marker.y}
              r={18}
              fill={COLORS.brand.green}
              opacity={0.12}
            />
          ))}

          {markers.map((marker) => (
            <Circle
              key={`${marker.id}-mid`}
              cx={marker.x}
              cy={marker.y}
              r={11}
              fill={COLORS.brand.green}
              opacity={0.16}
            />
          ))}

          {markers.map((marker) => (
            <Circle
              key={`${marker.id}-ring`}
              cx={marker.x}
              cy={marker.y}
              r={7}
              fill={COLORS.ui.transparent}
              stroke={COLORS.brand.green}
              strokeWidth={3}
            />
          ))}

          {markers.map((marker) => (
            <Circle
              key={`${marker.id}-core`}
              cx={marker.x}
              cy={marker.y}
              r={3.2}
              fill={COLORS.ui.white}
            />
          ))}
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
  },
  header: {
    minHeight: 68,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.bg.elevated,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border.default,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  liveDot: {
    width: 12,
    height: 12,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.brand.green,
    shadowColor: COLORS.brand.green,
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  headerLabel: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.6,
  },
  headerCount: {
    color: COLORS.brand.goldLight,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  mapStage: {
    height: 180,
    backgroundColor: COLORS.text.muted,
  },
});
