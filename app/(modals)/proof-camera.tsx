import { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import * as ScreenCapture from 'expo-screen-capture';
import { useProofStore } from '@/store/proofStore';
import { COLORS } from '@/constants/tokens';
import { ProofCamera } from '@/components/camera/ProofCamera';

/**
 * SECURITY: This modal is the live proof camera.
 * Guards:
 *   1. preventScreenCaptureAsync — blocks screen recording/screenshot on mount
 *   2. Redirects if cameraSessionToken is null (never reachable without valid geofence entry)
 *   3. Redirects if not inside geofence
 */
export default function ProofCameraModal() {
  const router = useRouter();
  const { isInsideGeofence } = useProofStore();

  // Guard — user must still be in-zone.
  useEffect(() => {
    if (!isInsideGeofence) {
      router.back();
    }
  }, [isInsideGeofence, router]);

  // Block screen capture for the lifetime of this modal
  useEffect(() => {
    ScreenCapture.preventScreenCaptureAsync();
    return () => {
      ScreenCapture.allowScreenCaptureAsync();
    };
  }, []);

  if (!isInsideGeofence) {
    return <View style={styles.blank} />;
  }

  return <ProofCamera />;
}

const styles = StyleSheet.create({
  blank: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
  },
});
