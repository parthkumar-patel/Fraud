import type { PressableProps } from 'react-native';
import { Pressable } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';

type FeedbackType = 'light' | 'medium' | 'heavy' | 'success' | 'warning';

interface HapticPressableProps extends PressableProps {
  feedbackType?: FeedbackType;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function HapticPressable({
  feedbackType = 'light',
  onPress,
  style,
  children,
  ...props
}: HapticPressableProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  function handlePressIn() {
    // eslint-disable-next-line react-hooks/immutability
    scale.value = withSpring(0.97, { damping: 20, stiffness: 300 });
  }

  function handlePressOut() {
    // eslint-disable-next-line react-hooks/immutability
    scale.value = withSpring(1, { damping: 20, stiffness: 300 });
  }

  async function handlePress(event: Parameters<NonNullable<PressableProps['onPress']>>[0]) {
    try {
      switch (feedbackType) {
        case 'light':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
        case 'medium':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          break;
        case 'heavy':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          break;
        case 'success':
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          break;
        case 'warning':
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          break;
      }
    } catch {
      // Haptics not supported on all devices — fail silently
    }
    onPress?.(event);
  }

  return (
    <AnimatedPressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={[animatedStyle, style as object]}
      {...props}
    >
      {children}
    </AnimatedPressable>
  );
}

export default HapticPressable;
