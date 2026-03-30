import { useEffect, useRef, useCallback } from 'react';
import * as Location from 'expo-location';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import { point, polygon } from '@turf/helpers';
import { useProofStore } from '@/store/proofStore';
import { useAuthStore } from '@/store/authStore';
import { isShortcutTestAccountEmail } from '@/lib/testAccounts';

const MAX_ACCURACY_METRES = 50;

interface GeofencePolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

interface Challenge {
  id: string;
  name: string;
  geofence_polygon: GeofencePolygon | null;
  min_session_minutes: number;
}

/**
 * Dual-layer geofence hook:
 *   Layer 1 — expo-location watchPositionAsync (continuous GPS)
 *   Layer 2 — turf.js booleanPointInPolygon (client-side polygon check)
 *   On confirmed entry → calls geofence-entry Edge Function
 *
 * Mount once when the user is authenticated and has an active challenge.
 */
export function useGeofence(challenge: Challenge | null) {
  const { session, user } = useAuthStore();
  const setCameraSession = useProofStore((state) => state.setCameraSession);
  const clearCameraSession = useProofStore((state) => state.clearCameraSession);
  const setInsideGeofence = useProofStore((state) => state.setInsideGeofence);
  const isInsideGeofence = useProofStore((state) => state.isInsideGeofence);
  const cameraSessionToken = useProofStore((state) => state.cameraSessionToken);

  const locationSubscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const isCallingEntryRef = useRef(false);
  const hasEnteredRef = useRef(false);

  const callGeofenceEntry = useCallback(
    async (lat: number, lng: number, accuracyM: number) => {
      if (!session || !challenge || isCallingEntryRef.current || hasEnteredRef.current) return;

      isCallingEntryRef.current = true;
      try {
        const res = await fetch(
          `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/geofence-entry`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({
              challenge_id: challenge.id,
              lat,
              lng,
              accuracy_m: accuracyM,
            }),
          },
        );

        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          console.warn('[useGeofence] Entry rejected:', errBody);
          return;
        }

        const data = (await res.json()) as {
          inside: boolean;
          camera_session_token: string;
          session_id: string;
          message: string;
        };

        if (data.inside && data.camera_session_token) {
          setCameraSession(data.camera_session_token, data.session_id, challenge.id);
          setInsideGeofence(true);
          hasEnteredRef.current = true;
        }
      } catch (err) {
        console.warn('[useGeofence] Entry call failed:', err);
      } finally {
        isCallingEntryRef.current = false;
      }
    },
    [session, challenge, setCameraSession, setInsideGeofence],
  );

  useEffect(() => {
    if (!challenge || !session) return;
    const isTestUser = isShortcutTestAccountEmail(user?.email);
    if (isTestUser) {
      if (!isInsideGeofence) {
        setInsideGeofence(true);
      }
      if (!cameraSessionToken) {
        setCameraSession('test-camera-session-token', 'test-session', challenge.id);
      }
      return;
    }

    const polygonCoords = challenge.geofence_polygon?.coordinates;
    if (!polygonCoords || polygonCoords.length === 0) {
      // No geofence configured for this challenge; ensure we don't keep stale entry state.
      if (isInsideGeofence) {
        setInsideGeofence(false);
      }
      hasEnteredRef.current = false;
      if (cameraSessionToken) {
        clearCameraSession();
      }
      return;
    }

    let cancelled = false;

    (async () => {
      const { status: fg } = await Location.requestForegroundPermissionsAsync();
      if (fg !== 'granted') {
        console.warn('[useGeofence] Foreground location permission denied');
        return;
      }

      locationSubscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: 10_000,
          distanceInterval: 5,
        },
        (locationUpdate) => {
          if (cancelled) return;

          const { latitude, longitude, accuracy } = locationUpdate.coords;

          // Layer 1: reject poor accuracy
          if (accuracy !== null && accuracy > MAX_ACCURACY_METRES) return;

          // Layer 2: turf.js client-side polygon check
          const pt = point([longitude, latitude]);
          const poly = polygon(polygonCoords);
          const inside = booleanPointInPolygon(pt, poly);

          if (inside && !hasEnteredRef.current) {
            callGeofenceEntry(latitude, longitude, accuracy ?? MAX_ACCURACY_METRES);
          } else if (!inside && hasEnteredRef.current) {
            // User exited geofence — clear session token
            setInsideGeofence(false);
            hasEnteredRef.current = false;
            clearCameraSession();
          }
        },
      );
    })();

    return () => {
      cancelled = true;
      locationSubscriptionRef.current?.remove();
      hasEnteredRef.current = false;
      isCallingEntryRef.current = false;
    };
  }, [
    challenge,
    session,
    user,
    isInsideGeofence,
    cameraSessionToken,
    callGeofenceEntry,
    clearCameraSession,
    setInsideGeofence,
    setCameraSession,
  ]);

  return { isInsideGeofence };
}
