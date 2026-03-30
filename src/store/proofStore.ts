import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, persist } from 'zustand/middleware';

/** One proof image captured during a workout (local URI + capture time). */
export interface WorkoutPhoto {
  uri: string;
  takenAt: string;
}

/** Persisted workout log. Legacy entries may only have `photoUri`. */
export interface WorkoutLogEntry {
  id: string;
  challengeId: string;
  startedAt: string;
  endedAt: string;
  durationMinutes: number;
  photos: WorkoutPhoto[];
  caption?: string | null;
  submissionId?: string | null;
  shareMessageId?: string | null;
  sharedAt?: string | null;
  /** @deprecated Use photos[] — kept for AsyncStorage migration */
  photoUri?: string;
}

function migrateWorkoutLogs(raw: unknown): WorkoutLogEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry): WorkoutLogEntry[] => {
    if (!entry || typeof entry !== 'object') {
      return [];
    }
    const e = entry as Record<string, unknown>;
    const endedAt = typeof e.endedAt === 'string' ? e.endedAt : new Date().toISOString();
    const existingPhotos = e.photos;
    if (Array.isArray(existingPhotos) && existingPhotos.length > 0) {
      const photos = existingPhotos
        .filter((p): p is WorkoutPhoto => {
          if (!p || typeof p !== 'object') return false;
          const o = p as Record<string, unknown>;
          return typeof o.uri === 'string' && typeof o.takenAt === 'string';
        })
        .map((p) => ({ uri: p.uri, takenAt: p.takenAt }));
      return [
        {
          id: String(e.id ?? Date.now()),
          challengeId: String(e.challengeId ?? ''),
          startedAt: String(e.startedAt ?? endedAt),
          endedAt,
          durationMinutes: Number(e.durationMinutes) || 0,
          photos,
          caption: typeof e.caption === 'string' ? e.caption : null,
          submissionId: typeof e.submissionId === 'string' ? e.submissionId : null,
          shareMessageId: typeof e.shareMessageId === 'string' ? e.shareMessageId : null,
          sharedAt: typeof e.sharedAt === 'string' ? e.sharedAt : null,
        },
      ];
    }
    const legacyUri = typeof e.photoUri === 'string' ? e.photoUri : '';
    return [
      {
        id: String(e.id ?? Date.now()),
        challengeId: String(e.challengeId ?? ''),
        startedAt: String(e.startedAt ?? endedAt),
        endedAt,
        durationMinutes: Number(e.durationMinutes) || 0,
        photos: legacyUri ? [{ uri: legacyUri, takenAt: endedAt }] : [],
        caption: typeof e.caption === 'string' ? e.caption : null,
        submissionId: typeof e.submissionId === 'string' ? e.submissionId : null,
        shareMessageId: typeof e.shareMessageId === 'string' ? e.shareMessageId : null,
        sharedAt: typeof e.sharedAt === 'string' ? e.sharedAt : null,
      },
    ];
  });
}

/**
 * Camera session token + active workout timer: not persisted.
 * Workout history (`workoutLogs`) persists via AsyncStorage; never store session tokens on disk.
 */
interface ProofStore {
  cameraSessionToken: string | null;
  sessionId: string | null;
  activeSessionChallengeId: string | null;
  sessionStartedAt: Date | null;
  workoutPausedAt: Date | null;
  workoutPausedTotalMs: number;
  isInsideGeofence: boolean;
  /** In-memory draft photos for the active workout (not persisted). */
  pendingWorkoutPhotos: WorkoutPhoto[];
  workoutLogs: WorkoutLogEntry[];

  setCameraSession: (token: string, sessionId: string, challengeId: string) => void;
  clearCameraSession: () => void;
  startWorkoutSession: (challengeId: string) => void;
  pauseWorkoutSession: () => void;
  resumeWorkoutSession: () => void;
  addPendingWorkoutPhoto: (photo: WorkoutPhoto) => void;
  clearPendingWorkoutPhotos: () => void;
  finishWorkoutSession: (photos: WorkoutPhoto[]) => WorkoutLogEntry | null;
  discardWorkoutSession: () => void;
  removeWorkoutLog: (logId: string) => void;
  updateWorkoutLogCaption: (logId: string, caption: string) => void;
  markWorkoutLogShared: (
    logId: string,
    payload: { submissionId: string; shareMessageId?: string | null; sharedAt?: string | null },
  ) => void;
  setInsideGeofence: (inside: boolean) => void;
}

export const useProofStore = create<ProofStore>()(
  persist(
    (set) => ({
      cameraSessionToken: null,
      sessionId: null,
      activeSessionChallengeId: null,
      sessionStartedAt: null,
      workoutPausedAt: null,
      workoutPausedTotalMs: 0,
      isInsideGeofence: false,
      pendingWorkoutPhotos: [],
      workoutLogs: [],

      setCameraSession: (token, sessionId, challengeId) =>
        set({
          cameraSessionToken: token,
          sessionId,
          activeSessionChallengeId: challengeId,
        }),

      clearCameraSession: () =>
        set({
          cameraSessionToken: null,
          sessionId: null,
          activeSessionChallengeId: null,
          sessionStartedAt: null,
          workoutPausedAt: null,
          workoutPausedTotalMs: 0,
          pendingWorkoutPhotos: [],
        }),

      startWorkoutSession: (challengeId) =>
        set((state) => {
          const isNew = !state.sessionStartedAt;
          return {
            sessionStartedAt: state.sessionStartedAt ?? new Date(),
            workoutPausedAt: state.sessionStartedAt ? state.workoutPausedAt : null,
            workoutPausedTotalMs: state.sessionStartedAt ? state.workoutPausedTotalMs : 0,
            activeSessionChallengeId: state.activeSessionChallengeId ?? challengeId,
            ...(isNew ? { pendingWorkoutPhotos: [] } : {}),
          };
        }),

      pauseWorkoutSession: () =>
        set((state) => {
          if (!state.sessionStartedAt || state.workoutPausedAt) return {};
          return { workoutPausedAt: new Date() };
        }),

      resumeWorkoutSession: () =>
        set((state) => {
          if (!state.sessionStartedAt || !state.workoutPausedAt) return {};
          const pausedForMs = Date.now() - state.workoutPausedAt.getTime();
          return {
            workoutPausedAt: null,
            workoutPausedTotalMs: state.workoutPausedTotalMs + Math.max(0, pausedForMs),
          };
        }),

      addPendingWorkoutPhoto: (photo) =>
        set((state) => ({
          pendingWorkoutPhotos: [...state.pendingWorkoutPhotos, photo],
        })),

      clearPendingWorkoutPhotos: () => set({ pendingWorkoutPhotos: [] }),

      finishWorkoutSession: (photos) => {
        let createdLog: WorkoutLogEntry | null = null;

        set((state) => {
          if (!state.sessionStartedAt || !state.activeSessionChallengeId || photos.length === 0) {
            return {};
          }

          const endedAt = state.workoutPausedAt ?? new Date();
          const startedAt = state.sessionStartedAt;
          const durationMinutes = Math.max(
            1,
            Math.round(
              (endedAt.getTime() - startedAt.getTime() - state.workoutPausedTotalMs) / 60_000,
            ),
          );

          createdLog = {
            id: `${endedAt.getTime()}`,
            challengeId: state.activeSessionChallengeId,
            startedAt: startedAt.toISOString(),
            endedAt: endedAt.toISOString(),
            durationMinutes,
            photos,
            caption: null,
            submissionId: null,
            shareMessageId: null,
            sharedAt: null,
          };

          return {
            sessionStartedAt: null,
            workoutPausedAt: null,
            workoutPausedTotalMs: 0,
            pendingWorkoutPhotos: [],
            workoutLogs: [createdLog, ...state.workoutLogs].slice(0, 10),
          };
        });

        return createdLog;
      },

      discardWorkoutSession: () =>
        set({
          cameraSessionToken: null,
          sessionId: null,
          activeSessionChallengeId: null,
          sessionStartedAt: null,
          workoutPausedAt: null,
          workoutPausedTotalMs: 0,
          pendingWorkoutPhotos: [],
        }),

      removeWorkoutLog: (logId) =>
        set((state) => ({
          workoutLogs: state.workoutLogs.filter((log) => log.id !== logId),
        })),

      updateWorkoutLogCaption: (logId, caption) =>
        set((state) => ({
          workoutLogs: state.workoutLogs.map((log) =>
            log.id === logId
              ? {
                  ...log,
                  caption: caption.trim() ? caption.trim() : null,
                }
              : log,
          ),
        })),

      markWorkoutLogShared: (logId, payload) =>
        set((state) => ({
          workoutLogs: state.workoutLogs.map((log) =>
            log.id === logId
              ? {
                  ...log,
                  submissionId: payload.submissionId,
                  shareMessageId: payload.shareMessageId ?? null,
                  sharedAt: payload.sharedAt ?? new Date().toISOString(),
                }
              : log,
          ),
        })),

      setInsideGeofence: (inside) =>
        set((state) => (state.isInsideGeofence === inside ? state : { isInsideGeofence: inside })),
    }),
    {
      name: 'proof-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        workoutLogs: state.workoutLogs,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<ProofStore> | undefined;
        const nextLogs =
          p?.workoutLogs !== undefined ? migrateWorkoutLogs(p.workoutLogs) : current.workoutLogs;
        return {
          ...current,
          workoutLogs: nextLogs,
          pendingWorkoutPhotos: [],
        };
      },
    },
  ),
);
