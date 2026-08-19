import { useEffect, useCallback } from 'react';
import { StyleSheet, View, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { MapPin } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/ui/ThemedText';
import { COLORS, SPACING, RADIUS, ANIMATION } from '@/constants/tokens';

interface GeofenceEntryBannerProps {
  challengeName: string;
  visible: boolean;
  onDismiss: () => void;
}

const BANNER_OFFSET = -120;
const AUTO_DISMISS_MS = 5000;

export function GeofenceEntryBanner({
  challengeName,
  visible,
  onDismiss,
}: GeofenceEntryBannerProps) {
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(BANNER_OFFSET);
  const opacity = useSharedValue(0);

  const dismiss = useCallback(() => {
    // Reanimated shared value mutation — required by the animation API
    // eslint-disable-next-line react-hooks/immutability
    translateY.value = withTiming(BANNER_OFFSET, { duration: 300 }, (finished) => {
      if (finished) runOnJS(onDismiss)();
    });
    // eslint-disable-next-line react-hooks/immutability
    opacity.value = withTiming(0, { duration: 250 });
  }, [onDismiss, translateY, opacity]);

  useEffect(() => {
    if (visible) {
      // eslint-disable-next-line react-hooks/immutability
      translateY.value = withSpring(0, ANIMATION.spring.bouncy);
      // eslint-disable-next-line react-hooks/immutability
      opacity.value = withTiming(1, { duration: 200 });

      const timer = setTimeout(() => {
        dismiss();
      }, AUTO_DISMISS_MS);
      return () => clearTimeout(timer);
    } else {
      dismiss();
    }
  }, [visible, dismiss, translateY, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[styles.banner, { top: insets.top + SPACING.sm }, animatedStyle]}
      pointerEvents="box-none"
    >
      <TouchableOpacity
        onPress={dismiss}
        activeOpacity={0.95}
        style={styles.inner}
        accessibilityRole="button"
        accessibilityLabel="Dismiss gym check-in banner"
      >
        <View style={styles.goldBar} />
        <View style={styles.iconContainer}>
          <MapPin color={COLORS.brand.gold} size={20} strokeWidth={2} />
        </View>
        <View style={styles.textContainer}>
          <ThemedText variant="small" style={styles.title}>
            {`You're inside ${challengeName}!`}
          </ThemedText>
          <ThemedText variant="micro" color={COLORS.text.secondary} style={styles.sub}>
            Session time is counting. Finish the timer, then add a photo.
          </ThemedText>
        </View>
        <ThemedText variant="micro" color={COLORS.text.muted}>
          ✕
        </ThemedText>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    zIndex: 999,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    shadowColor: COLORS.brand.gold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  goldBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: COLORS.brand.gold,
    borderTopLeftRadius: RADIUS.lg,
    borderBottomLeftRadius: RADIUS.lg,
  },
  iconContainer: {
    marginLeft: SPACING.sm,
  },
  textContainer: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  sub: {
    lineHeight: 16,
  },
});
