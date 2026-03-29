import { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { ThemedText } from '@/components/ui/ThemedText';
import { COLORS, SPACING } from '@/constants/tokens';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const RING_SIZE = 280;
const STROKE_WIDTH = 14;
const LOOP_COLORS = [COLORS.brand.gold, COLORS.brand.green, COLORS.brand.red] as const;
const TRACK_COLOR = COLORS.border.default;
const RADIUS = (RING_SIZE - STROKE_WIDTH) / 2;

interface ProgressRingProps {
  sessionsCompleted: number;
  sessionsTotal: number;
  fraudCount: number;
}

function ProgressArc({
  cx,
  cy,
  circumference,
  fraction,
  stroke,
  opacity = 1,
}: {
  cx: number;
  cy: number;
  circumference: number;
  fraction: number;
  stroke: string;
  opacity?: number;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(Math.max(0, Math.min(1, fraction)), {
      duration: 950,
      easing: Easing.out(Easing.cubic),
    });
  }, [fraction, progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));

  if (fraction <= 0) return null;

  return (
    <AnimatedCircle
      cx={cx}
      cy={cy}
      r={RADIUS}
      fill="transparent"
      stroke={stroke}
      strokeWidth={STROKE_WIDTH}
      strokeDasharray={circumference}
      strokeLinecap="round"
      animatedProps={animatedProps}
      opacity={opacity}
      transform={`rotate(-90 ${cx} ${cy})`}
    />
  );
}

export function ProgressRing({ sessionsCompleted, sessionsTotal, fraudCount }: ProgressRingProps) {
  const safeTotal = Math.max(1, sessionsTotal);
  const r = sessionsCompleted;
  const T = safeTotal;
  const progress = r / T;
  const percentage = Math.round(progress * 100);
  const overflow = Math.max(0, r - T);
  const lapIndex = Math.floor(progress);
  const currentLoopColor = LOOP_COLORS[Math.min(lapIndex, LOOP_COLORS.length - 1)];

  const goldFraction = r <= 0 ? 0 : Math.min(1, r / T);
  const greenFraction = r <= T ? 0 : Math.min(1, (r - T) / T);
  const redFraction = r <= 2 * T ? 0 : Math.min(1, (r - 2 * T) / T);

  const glowScale = useSharedValue(1);
  useEffect(() => {
    glowScale.value = withRepeat(
      withSequence(withTiming(1.02, { duration: 1500 }), withTiming(1, { duration: 1500 })),
      -1,
      true,
    );
  }, [glowScale]);

  const glowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: glowScale.value }],
  }));

  const cx = RING_SIZE / 2;
  const cy = RING_SIZE / 2;
  const circumference = 2 * Math.PI * RADIUS;
  const goldOpacity = redFraction > 0 ? 0.24 : greenFraction > 0 ? 0.42 : 1;
  const greenOpacity = redFraction > 0 ? 0.48 : 1;

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.glow,
          glowStyle,
          {
            shadowColor: currentLoopColor,
          },
        ]}
      />

      <Svg width={RING_SIZE} height={RING_SIZE} style={styles.svg}>
        <Circle
          cx={cx}
          cy={cy}
          r={RADIUS}
          fill="transparent"
          stroke={TRACK_COLOR}
          strokeWidth={STROKE_WIDTH}
          opacity={0.35}
        />
        <ProgressArc
          cx={cx}
          cy={cy}
          circumference={circumference}
          fraction={goldFraction}
          stroke={LOOP_COLORS[0]}
          opacity={goldOpacity}
        />
        <ProgressArc
          cx={cx}
          cy={cy}
          circumference={circumference}
          fraction={greenFraction}
          stroke={LOOP_COLORS[1]}
          opacity={greenOpacity}
        />
        <ProgressArc
          cx={cx}
          cy={cy}
          circumference={circumference}
          fraction={redFraction}
          stroke={LOOP_COLORS[2]}
        />
      </Svg>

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
        {overflow > 0 ? (
          <ThemedText variant="micro" color={COLORS.brand.gold} caps style={styles.overflowLabel}>
            +{overflow} Over Goal
          </ThemedText>
        ) : null}
        {lapIndex > 0 ? (
          <ThemedText variant="micro" color={currentLoopColor} caps style={styles.loopLabel}>
            Loop {lapIndex + 1}
          </ThemedText>
        ) : null}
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
  glow: {
    position: 'absolute',
    width: 206,
    height: 206,
    borderRadius: 103,
    backgroundColor: COLORS.ui.overlayGold20,
    opacity: 0.35,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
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
  overflowLabel: {
    letterSpacing: 1.4,
    marginTop: 2,
    fontWeight: '800',
  },
  loopLabel: {
    letterSpacing: 1.1,
    marginTop: 2,
    fontWeight: '800',
  },
});
