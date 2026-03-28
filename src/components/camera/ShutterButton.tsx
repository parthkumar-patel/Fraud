import { useEffect } from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { COLORS, TYPOGRAPHY } from '@/constants/tokens';

interface ShutterButtonProps {
  isReady: boolean;
  isRecording: boolean;
  remainingReadySeconds?: number;
  onPress: () => void;
}

export function ShutterButton({
  isReady,
  isRecording,
  remainingReadySeconds,
  onPress,
}: ShutterButtonProps) {
  const pulseScale = useSharedValue(1);

  useEffect(() => {
    if (isRecording) {
      pulseScale.value = withRepeat(
        withSequence(withTiming(0.92, { duration: 400 }), withTiming(1, { duration: 400 })),
        -1,
        true,
      );
    } else {
      // eslint-disable-next-line react-hooks/immutability
      pulseScale.value = withSpring(1);
    }
    // eslint-disable-next-line react-hooks/immutability
  }, [isRecording, pulseScale]);

  const innerAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  function formatCountdown(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isRecording}
      activeOpacity={0.8}
      style={styles.container}
    >
      <View style={[styles.outerRing, isReady ? styles.outerRingReady : styles.outerRingLocked]}>
        <Animated.View
          style={[
            styles.innerCircle,
            isRecording
              ? styles.innerCircleRecording
              : isReady
                ? styles.innerCircleReady
                : styles.innerCircleLocked,
            innerAnimStyle,
          ]}
        />
      </View>

      {!isReady && remainingReadySeconds !== undefined && remainingReadySeconds > 0 && (
        <View style={styles.labelContainer}>
          <Text style={styles.labelText}>{formatCountdown(remainingReadySeconds)} left</Text>
        </View>
      )}
      {isRecording && (
        <View style={styles.labelContainer}>
          <Text style={[styles.labelText, styles.recordingLabel]}>REC</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 8,
  },
  outerRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRingReady: {
    borderColor: COLORS.brand.gold,
  },
  outerRingLocked: {
    borderColor: COLORS.text.muted,
  },
  innerCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
  },
  innerCircleReady: {
    backgroundColor: COLORS.ui.white,
  },
  innerCircleLocked: {
    backgroundColor: COLORS.border.default,
  },
  innerCircleRecording: {
    backgroundColor: COLORS.brand.red,
  },
  labelContainer: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: COLORS.ui.overlayBlack60,
    borderRadius: 4,
  },
  labelText: {
    fontFamily: TYPOGRAPHY.fonts.mono,
    fontSize: TYPOGRAPHY.sizes.micro,
    color: COLORS.text.secondary,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  recordingLabel: {
    color: COLORS.brand.red,
    fontWeight: '700',
  },
});
