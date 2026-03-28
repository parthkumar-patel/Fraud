import { View, Text, StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '@/constants/tokens';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { useAuthStore } from '@/store/authStore';
import { useAuthGate } from '@/hooks/useAuthGate';

export default function ChallengesScreen() {
  const { isGuest } = useAuthStore();
  const { ensureAuthenticated } = useAuthGate();

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Challenges</Text>
      <Text style={styles.sub}>
        {isGuest
          ? 'Preview mode: sign in to join, create, and manage challenge packs.'
          : 'Challenges hub is rolling out next sprint.'}
      </Text>
      {isGuest ? (
        <HapticPressable
          style={styles.btn}
          onPress={() => ensureAuthenticated('/(tabs)/challenges')}
        >
          <Text style={styles.btnText}>Sign in to unlock Challenges</Text>
        </HapticPressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  text: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '700',
  },
  sub: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.small,
    textAlign: 'center',
    maxWidth: 280,
  },
  btn: {
    marginTop: SPACING.md,
    height: 48,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
});
