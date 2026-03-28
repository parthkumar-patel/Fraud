import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useAuthStore } from '@/store/authStore';
import { AuthEvents, track } from '@/lib/analytics';

export default function AuthRequiredModal() {
  const router = useRouter();
  const { setPendingAuthActionPath } = useAuthStore();

  function goToAuthChoice() {
    track(AuthEvents.authGateShown, { action: 'continue' });
    router.replace('/(auth)/auth-choice');
  }

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.title}>Sign in to continue</Text>
        <Text style={styles.body}>
          This action is protected so your progress and anti-fraud trust data can be safely tied to
          your account.
        </Text>

        <HapticPressable style={styles.primaryBtn} onPress={goToAuthChoice}>
          <Text style={styles.primaryText}>Continue with Google or Email</Text>
        </HapticPressable>

        <HapticPressable
          style={styles.secondaryBtn}
          onPress={() => {
            track(AuthEvents.authGateShown, { action: 'dismiss' });
            setPendingAuthActionPath(null);
            router.back();
          }}
        >
          <Text style={styles.secondaryText}>Not now</Text>
        </HapticPressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: COLORS.bg.overlay,
    justifyContent: 'flex-end',
    padding: SPACING.md,
  },
  card: {
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  title: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
  },
  body: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  primaryBtn: {
    height: 52,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  secondaryBtn: {
    height: 48,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
  },
});
