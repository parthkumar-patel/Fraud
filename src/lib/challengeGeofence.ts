export type LngLat = [number, number];

export type PolygonGeometry = {
  type: 'Polygon';
  coordinates: number[][][];
};

const METERS_PER_DEGREE_LAT = 111_320;

export const REC_NORTH_CENTER: LngLat = [-123.249, 49.261];

/** ISO 3166-1 alpha-2: restrict challenge location search to Canada. */
export const GEOFENCE_GEOCODE_COUNTRY = 'ca';

/**
 * Metro Vancouver / Lower Mainland bounding box for soft filtering (minLng, minLat, maxLng, maxLat).
 * Matches Mapbox Geocoding `bbox` parameter order.
 */
export const VANCOUVER_METRO_BBOX: readonly [number, number, number, number] = [
  -123.65, 48.98, -122.15, 49.5,
];

export function lngLatSquaredDistance(a: LngLat, b: LngLat): number {
  const dLng = a[0] - b[0];
  const dLat = a[1] - b[1];
  return dLng * dLng + dLat * dLat;
}

export function lngLatInBbox(
  [lng, lat]: LngLat,
  bbox: readonly [number, number, number, number],
): boolean {
  const [minLng, minLat, maxLng, maxLat] = bbox;
  return lng >= minLng && lng <= maxLng && lat >= minLat && lat <= maxLat;
}

/** Sort geocode hits nearest-first relative to `origin` (e.g. map center). */
export function sortGeocodeResultsByProximity<T extends { center: LngLat }>(
  items: T[],
  origin: LngLat,
): T[] {
  return [...items].sort(
    (x, y) => lngLatSquaredDistance(x.center, origin) - lngLatSquaredDistance(y.center, origin),
  );
}

export const REC_NORTH_POLYGON: LngLat[] = [
  [-123.2502, 49.2616],
  [-123.2484, 49.2614],
  [-123.2481, 49.2604],
  [-123.2499, 49.2602],
];

export function toPolygon(points: LngLat[]): PolygonGeometry | null {
  if (points.length < 3) return null;
  const firstPoint = points[0];
  if (!firstPoint) return null;

  return {
    type: 'Polygon',
    coordinates: [[...points, firstPoint]],
  };
}

export function getStoredPoints(raw: unknown): LngLat[] {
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

export function centroid(points: LngLat[]): LngLat {
  if (points.length === 0) return REC_NORTH_CENTER;

  const [lngTotal, latTotal] = points.reduce(
    (acc, point) => [acc[0] + point[0], acc[1] + point[1]],
    [0, 0],
  );

  return [lngTotal / points.length, latTotal / points.length];
}

export function inferCenterFromPolygon(raw: unknown, fallback: LngLat = REC_NORTH_CENTER): LngLat {
  const points = getStoredPoints(raw);
  return points.length > 0 ? centroid(points) : fallback;
}

export function scalePolygon(points: LngLat[], scale: number): PolygonGeometry | null {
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

export function isPolygonLargeEnough(points: LngLat[]) {
  if (points.length < 3) return false;
  const lngs = points.map(([lng]) => lng);
  const lats = points.map(([, lat]) => lat);
  const lngSpan = Math.max(...lngs) - Math.min(...lngs);
  const latSpan = Math.max(...lats) - Math.min(...lats);
  return lngSpan > 0.00015 && latSpan > 0.00015;
}

export function readCoordinatesFromEvent(event: unknown): LngLat | null {
  if (!event || typeof event !== 'object') return null;
  const geometry = (event as { geometry?: { coordinates?: unknown } }).geometry;
  const coordinates = geometry?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) return null;

  const [lng, lat] = coordinates;
  if (typeof lng !== 'number' || typeof lat !== 'number') return null;
  return [lng, lat];
}

export function shiftPolygon(points: LngLat[], targetCenter: LngLat): LngLat[] {
  if (points.length === 0) return [];
  const [centerLng, centerLat] = centroid(points);
  return points.map(
    ([lng, lat]) =>
      [targetCenter[0] + (lng - centerLng), targetCenter[1] + (lat - centerLat)] as LngLat,
  );
}

function metersToLatDelta(meters: number) {
  return meters / METERS_PER_DEGREE_LAT;
}

function metersToLngDelta(meters: number, latitude: number) {
  const latitudeFactor = Math.max(Math.cos((latitude * Math.PI) / 180), 0.2);
  return meters / (METERS_PER_DEGREE_LAT * latitudeFactor);
}

export function buildSquarePolygon(center: LngLat, radiusMeters: number): LngLat[] {
  const safeRadius = Math.max(radiusMeters, 40);
  const latDelta = metersToLatDelta(safeRadius);
  const lngDelta = metersToLngDelta(safeRadius, center[1]);

  return [
    [center[0] - lngDelta, center[1] + latDelta],
    [center[0] + lngDelta, center[1] + latDelta],
    [center[0] + lngDelta, center[1] - latDelta],
    [center[0] - lngDelta, center[1] - latDelta],
  ];
}
