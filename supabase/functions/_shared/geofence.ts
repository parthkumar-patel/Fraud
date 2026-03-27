// @deno-types="npm:@turf/boolean-point-in-polygon@6"
// Using npm: specifier for Deno compatibility
import booleanPointInPolygon from 'npm:@turf/boolean-point-in-polygon@6';
import { point, polygon, buffer } from 'npm:@turf/turf@6';

export interface GeofencePolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

/**
 * Server-side dual-validation: check if [lng, lat] is inside the polygon,
 * with an optional buffer in metres (default 15m to account for GPS drift).
 */
export function isInsideGeofence(
  lat: number,
  lng: number,
  geofencePolygon: GeofencePolygon,
  bufferMetres = 15,
): boolean {
  const pt = point([lng, lat]);
  const poly = polygon(geofencePolygon.coordinates);

  // First check exact polygon
  if (booleanPointInPolygon(pt, poly)) return true;

  // Then check with buffer (handles GPS drift at boundary)
  const buffered = buffer(poly, bufferMetres, { units: 'meters' });
  return booleanPointInPolygon(pt, buffered as ReturnType<typeof polygon>);
}
