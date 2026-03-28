import { View, Text, StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '@/constants/tokens';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { useAuthStore } from '@/store/authStore';
import { useAuthGate } from '@/hooks/useAuthGate';

export default function HubScreen() {
  const { isGuest } = useAuthStore();
  const { ensureAuthenticated } = useAuthGate();

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Group Hub</Text>
      <Text style={styles.sub}>
        {isGuest
          ? 'Guest users can preview. Sign in to chat, vault, and protocol threads.'
          : 'Group hub modules are being expanded in the next sprint.'}
      </Text>
      {isGuest ? (
        <HapticPressable style={styles.btn} onPress={() => ensureAuthenticated('/(tabs)/hub')}>
          <Text style={styles.btnText}>Sign in to unlock Group Hub</Text>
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
