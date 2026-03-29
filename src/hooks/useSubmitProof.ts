import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { useProofStore } from '@/store/proofStore';
import { useAuthStore } from '@/store/authStore';
import { queryKeys } from '@/lib/queryKeys';

interface SubmitProofParams {
  videoUri: string;
  challengeId: string;
  sessionDurationMinutes: number;
}

interface SubmitProofResult {
  submission_id: string;
  status: 'verified';
  xp_awarded: number;
  score_awarded: number;
  streak_updated: boolean;
  group_notified: boolean;
  signed_url: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  GPS_ACCURACY: 'GPS signal too weak. Move outdoors and try again.',
  GEOFENCE_MISS: 'You appear to have left the challenge zone.',
  SESSION_TOO_SHORT: 'Keep grinding — 45 min minimum required.',
  INVALID_SESSION_TOKEN: 'Session expired. Re-enter the geofence to start a new session.',
  DAILY_LIMIT: "You've already submitted 3 proofs today. Beast mode.",
  COOLDOWN: 'Easy tiger. Wait 20 minutes before your next proof.',
  FILE_TOO_LARGE: 'Video is too large (max 50MB).',
  UPLOAD_FAILED: 'Upload failed. Check your connection and try again.',
  OUTSIDE_GEOFENCE: 'Your GPS shows you outside the zone.',
};

export function useSubmitProof() {
  const queryClient = useQueryClient();
  const { cameraSessionToken, activeSessionChallengeId, clearCameraSession } = useProofStore();
  const { session } = useAuthStore();

  const mutation = useMutation<SubmitProofResult, Error, SubmitProofParams>({
    mutationFn: async ({ videoUri, challengeId, sessionDurationMinutes }) => {
      if (!cameraSessionToken) throw new Error('No active camera session');
      if (!session?.access_token) throw new Error('Not authenticated');

      // Get current GPS for submission
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const formData = new FormData();
      formData.append('challenge_id', challengeId);
      formData.append('camera_session_token', cameraSessionToken);
      formData.append('gps_lat', loc.coords.latitude.toString());
      formData.append('gps_lng', loc.coords.longitude.toString());
      formData.append('session_duration_minutes', sessionDurationMinutes.toString());
      formData.append('media', {
        uri: videoUri,
        type: 'video/mp4',
        name: 'proof.mp4',
      } as unknown as Blob);

      const res = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/submit-proof`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        const userMsg = ERROR_MESSAGES[data.code] ?? data.error ?? 'Submission failed. Try again.';
        throw new Error(userMsg);
      }

      return data as SubmitProofResult;
    },

    onSuccess: (_data) => {
      // SECURITY: always clear token after use, regardless of result
      clearCameraSession();

      // Invalidate dashboard + proof feed queries
      if (activeSessionChallengeId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard(activeSessionChallengeId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.proofFeed(activeSessionChallengeId) });
        queryClient.invalidateQueries({
          queryKey: queryKeys.challengeMember(activeSessionChallengeId, session?.user.id),
        });
      }
    },

    onError: (_err) => {
      // SECURITY: still clear the camera session token on failure
      // User must re-enter geofence to get a new one
      clearCameraSession();
    },
  });

  return mutation;
}
