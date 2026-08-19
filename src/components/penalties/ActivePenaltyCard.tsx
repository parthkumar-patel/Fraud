import { StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, ChevronRight } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import type { ActivePenalty } from '@/hooks/useMyActivePenalty';

export function ActivePenaltyCard({
  penalty,
  onPress,
  compact = false,
}: {
  penalty: ActivePenalty;
  onPress: () => void;
  compact?: boolean;
}) {
  return (
    <HapticPressable
      feedbackType="medium"
      style={[styles.card, compact && styles.cardCompact]}
      onPress={onPress}
    >
      <View style={styles.iconWrap}>
        <AlertTriangle color={COLORS.brand.red} size={18} strokeWidth={2} />
      </View>
      <View style={styles.copy}>
        <Text style={styles.eyebrow}>Current consequence</Text>
        <Text style={styles.title}>{penalty.penaltyLabel.toUpperCase()}</Text>
        <Text style={styles.body}>
          {penalty.challengeName} · {penalty.statusLabel} · {penalty.shortfallLabel}
        </Text>
      </View>
      <ChevronRight color={COLORS.text.muted} size={18} strokeWidth={2} />
    </HapticPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.fraud,
    backgroundColor: COLORS.ui.overlayRed40,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  cardCompact: {
    paddingVertical: SPACING.sm,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.ui.overlayBlack45,
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  eyebrow: {
    color: COLORS.brand.red,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  title: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
  },
  body: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 19,
  },
});
