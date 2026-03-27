import { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, { useSharedValue, useAnimatedProps, withSpring } from 'react-native-reanimated';
import { ThemedText } from '@/components/ui/ThemedText';
import { COLORS, SPACING } from '@/constants/tokens';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const RING_SIZE = 280;
const STROKE_WIDTH = 14;
const RADIUS = (RING_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface ProgressRingProps {
  sessionsCompleted: number;
  sessionsTotal: number;
  fraudCount: number;
}

export function ProgressRing({ sessionsCompleted, sessionsTotal, fraudCount }: ProgressRingProps) {
  const progress = sessionsTotal > 0 ? sessionsCompleted / sessionsTotal : 0;
  const animatedOffset = useSharedValue(CIRCUMFERENCE);

  useEffect(() => {
    const targetOffset = CIRCUMFERENCE * (1 - progress);
    animatedOffset.value = withSpring(targetOffset, { damping: 20, stiffness: 120 });
  }, [progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: animatedOffset.value,
  }));

  const percentage = Math.round(progress * 100);
  const cx = RING_SIZE / 2;
  const cy = RING_SIZE / 2;

  return (
    <View style={styles.container}>
      <Svg width={RING_SIZE} height={RING_SIZE} style={styles.svg}>
        {/* Track (gray background) */}
        <Circle
          cx={cx}
          cy={cy}
          r={RADIUS}
          fill="transparent"
          stroke="#30363D"
          strokeWidth={STROKE_WIDTH}
        />
        {/* Red arc (incomplete — full circle behind gold) */}
        <Circle
          cx={cx}
          cy={cy}
          r={RADIUS}
          fill="transparent"
          stroke={COLORS.brand.red}
          strokeWidth={STROKE_WIDTH}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={0}
          strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cy})`}
        />
        {/* Gold arc (completed sessions) */}
        <AnimatedCircle
          cx={cx}
          cy={cy}
          r={RADIUS}
          fill="transparent"
          stroke={COLORS.brand.gold}
          strokeWidth={STROKE_WIDTH}
          strokeDasharray={CIRCUMFERENCE}
          animatedProps={animatedProps}
          strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cy})`}
        />
      </Svg>

      {/* Center text */}
      <View style={styles.centerContent}>
        <ThemedText variant="h1" style={styles.percentageText}>
          {percentage}%
        </ThemedText>
        <ThemedText variant="small" color={COLORS.brand.gold} caps style={styles.sessionsLabel}>
          {sessionsCompleted}/{sessionsTotal} Sessions
        </ThemedText>
        <ThemedText
          variant="micro"
          color={fraudCount > 0 ? COLORS.brand.red : COLORS.brand.green}
          caps
          style={styles.fraudLabel}
        >
          {fraudCount === 0 ? '0 Frauds' : `${fraudCount} Fraud${fraudCount > 1 ? 's' : ''}`}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    position: 'absolute',
  },
  centerContent: {
    alignItems: 'center',
    gap: SPACING.xs,
  },
  percentageText: {
    fontSize: 56,
    fontWeight: '900',
    color: COLORS.text.primary,
    lineHeight: 60,
  },
  sessionsLabel: {
    letterSpacing: 2,
    opacity: 0.9,
  },
  fraudLabel: {
    letterSpacing: 2,
    opacity: 0.8,
    marginTop: 2,
  },
});
