import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';

export default function ForgotPasswordScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Check your email</Text>
      <Text style={styles.sub}>
        We sent a password reset link. Follow it, then come back and sign in with your new password.
      </Text>

      <HapticPressable style={styles.btn} onPress={() => router.replace('/(auth)/email-sign-in')}>
        <Text style={styles.btnText}>Back to sign in</Text>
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
  title: { color: COLORS.text.primary, fontSize: TYPOGRAPHY.sizes.h2, fontWeight: '900' },
  sub: { color: COLORS.text.secondary, fontSize: TYPOGRAPHY.sizes.small, lineHeight: 20 },
  btn: {
    height: 54,
    borderRadius: RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.brand.gold,
  },
  btnText: { color: COLORS.text.inverse, fontSize: TYPOGRAPHY.sizes.body, fontWeight: '900' },
});
