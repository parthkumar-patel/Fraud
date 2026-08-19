import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Circle } from 'react-native-svg';
import { Flame } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';

export function ProfileHeroRing({
  progress,
  avatarUrl,
  initial,
  streakCount,
  subLabel,
  compact = false,
}: {
  progress: number;
  avatarUrl: string | null;
  initial: string;
  streakCount: number;
  subLabel: string;
  compact?: boolean;
}) {
  const ringSize = compact ? 184 : 208;
  const strokeWidth = compact ? 9 : 10;
  const avatarSize = compact ? 132 : 152;
  const radiusValue = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radiusValue;
  const safeProgress = Math.max(0, Math.min(1, progress));
  const dashOffset = circumference * (1 - safeProgress);

  return (
    <View style={styles.wrap}>
      <View style={[styles.ringWrap, { width: ringSize, height: ringSize }]}>
        <Svg width={ringSize} height={ringSize} style={styles.svg}>
          <Circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={radiusValue}
            stroke={COLORS.border.default}
            strokeWidth={strokeWidth}
            fill="none"
            opacity={0.5}
          />
          <Circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={radiusValue}
            stroke={COLORS.brand.gold}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
          />
        </Svg>

        <View
          style={[
            styles.avatarWrap,
            {
              width: avatarSize,
              height: avatarSize,
              borderRadius: avatarSize / 2,
            },
          ]}
        >
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={[styles.avatarInitial, compact && styles.avatarInitialCompact]}>
                {initial}
              </Text>
            </View>
          )}
        </View>

        {streakCount > 0 ? (
          <View style={styles.streakBadge}>
            <Flame color={COLORS.brand.gold} size={16} strokeWidth={2} />
            <Text style={styles.streakBadgeText}>{streakCount} DAY STREAK</Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.subLabel}>{subLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: SPACING.md,
  },
  ringWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    position: 'absolute',
  },
  avatarWrap: {
    overflow: 'hidden',
    borderWidth: 4,
    borderColor: COLORS.bg.primary,
    backgroundColor: COLORS.bg.secondary,
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: COLORS.text.primary,
    fontSize: 46,
    fontWeight: '900',
  },
  avatarInitialCompact: {
    fontSize: 38,
  },
  streakBadge: {
    position: 'absolute',
    bottom: -4,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.bg.elevated,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  streakBadgeText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  subLabel: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
  },
});
