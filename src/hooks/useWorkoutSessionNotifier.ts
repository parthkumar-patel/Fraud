import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { useProofStore } from '@/store/proofStore';
import { useAuthStore } from '@/store/authStore';
import { isShortcutTestAccountEmail } from '@/lib/testAccounts';

const DEFAULT_MIN_SESSION_MINUTES = 45;
const TEST_MIN_SESSION_MINUTES = 1;

export function useWorkoutSessionNotifier() {
  const { user } = useAuthStore();
  const { sessionStartedAt, workoutPausedAt, workoutPausedTotalMs } = useProofStore();
  const appStateRef = useRef(AppState.currentState);
  const notificationIdsRef = useRef<string[]>([]);
  const readyCueFiredRef = useRef(false);

  const minSessionMinutes = isShortcutTestAccountEmail(user?.email)
    ? TEST_MIN_SESSION_MINUTES
    : DEFAULT_MIN_SESSION_MINUTES;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      appStateRef.current = nextState;
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!sessionStartedAt) {
      readyCueFiredRef.current = false;
      return;
    }

    if (workoutPausedAt) return;

    const minSessionMs = minSessionMinutes * 60_000;
    const intervalId = setInterval(() => {
      const elapsedMs = Math.max(0, Date.now() - sessionStartedAt.getTime() - workoutPausedTotalMs);
      if (elapsedMs < minSessionMs || readyCueFiredRef.current) return;

      readyCueFiredRef.current = true;
      if (appStateRef.current === 'active') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    }, 1000);

    return () => clearInterval(intervalId);
  }, [minSessionMinutes, sessionStartedAt, workoutPausedAt, workoutPausedTotalMs]);

  useEffect(() => {
    async function clearScheduledNotifications() {
      if (notificationIdsRef.current.length === 0) return;
      await Promise.all(
        notificationIdsRef.current.map((id) =>
          Notifications.cancelScheduledNotificationAsync(id).catch(() => {}),
        ),
      );
      notificationIdsRef.current = [];
    }

    if (!sessionStartedAt || workoutPausedAt) {
      void clearScheduledNotifications();
      return;
    }

    const minSessionMs = minSessionMinutes * 60_000;
    const elapsedMs = Math.max(0, Date.now() - sessionStartedAt.getTime() - workoutPausedTotalMs);
    const remainingMs = Math.max(0, minSessionMs - elapsedMs);

    if (remainingMs <= 0) {
      void clearScheduledNotifications();
      return;
    }

    (async () => {
      await clearScheduledNotifications();

      const permission = await Notifications.getPermissionsAsync();
      const status =
        permission.status === 'granted'
          ? permission.status
          : (await Notifications.requestPermissionsAsync()).status;
      if (status !== 'granted') return;

      const remainingSec = Math.ceil(remainingMs / 1000);
      const halfwaySeconds = Math.floor(remainingSec / 2);

      if (halfwaySeconds >= 45) {
        const midwayId = await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Stay locked in',
            body: 'Keep stacking clean minutes. Your proof window is getting closer.',
            data: { type: 'workout-midway' },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: halfwaySeconds,
          },
        });
        notificationIdsRef.current.push(midwayId);
      }

      const readyId = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Minimum time met',
          body: 'You can capture proof now or finish the workout when you are ready.',
          data: { type: 'workout-ready' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: Math.max(1, remainingSec),
        },
      });
      notificationIdsRef.current.push(readyId);
    })();

    return () => {
      void clearScheduledNotifications();
    };
  }, [minSessionMinutes, sessionStartedAt, workoutPausedAt, workoutPausedTotalMs]);
}
