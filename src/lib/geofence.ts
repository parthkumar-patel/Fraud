import type { Database } from '@/types/database';

export interface GeofencePolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

export function normalizeGeofencePolygon(
  value: Database['public']['Tables']['challenges']['Row']['geofence_polygon'],
): GeofencePolygon | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  const type = 'type' in value ? value.type : null;
  const coordinates = 'coordinates' in value ? value.coordinates : null;

  if (type !== 'Polygon' || !Array.isArray(coordinates)) {
    return null;
  }

  return {
    type: 'Polygon',
    coordinates: coordinates as number[][][],
  };
}
