import { useEffect } from 'react';
import { StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { ThemedText } from '@/components/ui/ThemedText';
import { COLORS, SPACING, RADIUS, ANIMATION } from '@/constants/tokens';
import { useProofStore } from '@/store/proofStore';

const MIN_SESSION_MINUTES = 45;
const BOTTOM_NAV_HEIGHT = 56;

export function ProofCTABar() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isInsideGeofence, sessionStartedAt, cameraSessionToken } = useProofStore();

  const sessionStartMs = sessionStartedAt?.getTime() ?? 0;
  const nowMs = new Date().getTime();
  const sessionMinutes = sessionStartedAt ? (nowMs - sessionStartMs) / 60_000 : 0;

  const isReady =
    isInsideGeofence && sessionMinutes >= MIN_SESSION_MINUTES && cameraSessionToken !== null;

  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(1);

  useEffect(() => {
    if (!isReady) {
      pulseScale.value = withTiming(1);
      pulseOpacity.value = withTiming(0.5);
      return;
    }

    pulseOpacity.value = withTiming(1);

    // Pulse every 3 seconds
    const runPulse = () => {
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.04, { duration: ANIMATION.pulse.duration / 2 }),
          withTiming(1, { duration: ANIMATION.pulse.duration / 2 }),
        ),
        -1,
        false,
      );
    };

    runPulse();

    // Haptic on each pulse cycle
    const hapticInterval = setInterval(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }, ANIMATION.pulse.duration);

    return () => {
      clearInterval(hapticInterval);
    };
  }, [isReady]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  function handlePress() {
    if (!isReady) {
      if (!isInsideGeofence) {
        Alert.alert('Not inside the zone', 'Get to Rec North to start your session.');
      } else if (sessionMinutes < MIN_SESSION_MINUTES) {
        const remaining = Math.ceil(MIN_SESSION_MINUTES - sessionMinutes);
        Alert.alert(
          'Stay a bit longer',
          `${remaining} more minute${remaining > 1 ? 's' : ''} until you can post proof.`,
        );
      }
      return;
    }
    router.push('/(modals)/proof-camera');
  }

  const bottomOffset = BOTTOM_NAV_HEIGHT + insets.bottom + SPACING.sm;

  return (
    <Animated.View style={[styles.container, { bottom: bottomOffset }, animatedStyle]}>
      <HapticPressable
        feedbackType={isReady ? 'medium' : 'light'}
        style={[styles.bar, !isReady && styles.barDisabled]}
        onPress={handlePress}
      >
        <Camera
          color={isReady ? COLORS.text.inverse : COLORS.text.muted}
          size={20}
          strokeWidth={2}
        />
        <ThemedText
          variant="small"
          caps
          style={[styles.ctaText, !isReady && styles.ctaTextDisabled]}
        >
          {'LIVE OR IT DIDN\u2019T HAPPEN'}
        </ThemedText>
      </HapticPressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    zIndex: 40,
  },
  bar: {
    height: 56,
    borderRadius: RADIUS.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.brand.gold,
    shadowColor: COLORS.brand.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  barDisabled: {
    backgroundColor: COLORS.bg.elevated,
    shadowOpacity: 0,
    elevation: 0,
  },
  ctaText: {
    color: COLORS.text.inverse,
    fontWeight: '900',
    letterSpacing: 2,
  },
  ctaTextDisabled: {
    color: COLORS.text.muted,
  },
});
