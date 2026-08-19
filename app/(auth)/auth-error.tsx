import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useAuthStore } from '@/store/authStore';

export default function AuthErrorScreen() {
  const router = useRouter();
  const continueAsGuest = useAuthStore((state) => state.continueAsGuest);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Authentication error</Text>
      <Text style={styles.sub}>
        Something interrupted sign in. You can retry with another provider or continue as guest.
      </Text>

      <HapticPressable
        accessibilityLabel="Try sign in again"
        style={styles.primaryBtn}
        onPress={() => router.replace('/(auth)/auth-choice')}
      >
        <Text style={styles.primaryText}>Try sign in again</Text>
      </HapticPressable>

      <HapticPressable
        accessibilityLabel="Continue as guest"
        style={styles.secondaryBtn}
        onPress={() => {
          continueAsGuest();
          router.replace('/(tabs)');
        }}
      >
        <Text style={styles.secondaryText}>Continue as guest</Text>
      </HapticPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    gap: SPACING.md,
  },
  title: {
    color: COLORS.brand.red,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
  },
  sub: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  primaryBtn: {
    height: 54,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
  },
  secondaryBtn: {
    height: 52,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '700',
  },
});
