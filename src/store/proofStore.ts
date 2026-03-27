import { create } from 'zustand';

/**
 * SECURITY CRITICAL: This store is MEMORY ONLY.
 * - No `persist` middleware — tokens never touch AsyncStorage or disk.
 * - `clearCameraSession` MUST be called on sign-out and app background.
 * - `cameraSessionToken` is single-use: invalidated immediately on submit.
 */
interface ProofStore {
  cameraSessionToken: string | null;
  sessionId: string | null;
  activeSessionChallengeId: string | null;
  sessionStartedAt: Date | null;
  isInsideGeofence: boolean;

  setCameraSession: (token: string, sessionId: string, challengeId: string) => void;
  clearCameraSession: () => void;
  setInsideGeofence: (inside: boolean) => void;
}

export const useProofStore = create<ProofStore>((set) => ({
  cameraSessionToken: null,
  sessionId: null,
  activeSessionChallengeId: null,
  sessionStartedAt: null,
  isInsideGeofence: false,

  setCameraSession: (token, sessionId, challengeId) =>
    set({
      cameraSessionToken: token,
      sessionId,
      activeSessionChallengeId: challengeId,
      sessionStartedAt: new Date(),
    }),

  clearCameraSession: () =>
    set({
      cameraSessionToken: null,
      sessionId: null,
      activeSessionChallengeId: null,
      sessionStartedAt: null,
    }),

  setInsideGeofence: (inside) => set({ isInsideGeofence: inside }),
}));
