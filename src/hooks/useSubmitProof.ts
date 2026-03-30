import { useMutation } from '@tanstack/react-query';
import { useProofStore } from '@/store/proofStore';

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

const LIVE_PROOF_DISABLED_MESSAGE =
  'Live video proof is not enabled in this build yet. Use the current in-app photo proof flow instead.';

const ERROR_MESSAGES: Record<string, string> = {
  LIVE_PROOF_DISABLED: LIVE_PROOF_DISABLED_MESSAGE,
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
  const { clearCameraSession } = useProofStore();

  const mutation = useMutation<SubmitProofResult, Error, SubmitProofParams>({
    mutationFn: async ({ videoUri, challengeId, sessionDurationMinutes }) => {
      void videoUri;
      void challengeId;
      void sessionDurationMinutes;
      const message = ERROR_MESSAGES.LIVE_PROOF_DISABLED ?? 'Submission failed. Try again.';
      throw new Error(message);
    },
    onError: () => {
      clearCameraSession();
    },
  });

  return mutation;
}
