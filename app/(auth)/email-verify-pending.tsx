import { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { getAuthErrorMessage } from '@/lib/authErrors';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';

export default function EmailVerifyPendingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const continueAsGuest = useAuthStore((state) => state.continueAsGuest);
  const [email, setEmail] = useState('');
  const [isResending, setIsResending] = useState(false);

  async function handleResend() {
    if (!email) {
      Alert.alert('Email required', 'Enter your account email to resend verification.');
      return;
    }

    setIsResending(true);
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: 'fraud:///(auth)/email-sign-in' },
    });
    setIsResending(false);

    if (error) {
      Alert.alert('Unable to resend', getAuthErrorMessage(error, 'resend_verification'));
      return;
    }
    Alert.alert('Sent', 'Verification email sent. OTP/link expires in about 1 hour.');
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + SPACING.xl }]}>
      <Text style={styles.title}>Verify your email</Text>
      <Text style={styles.sub}>
        You can explore the app, but verification unlocks bonus points and trust badge visibility.
      </Text>

      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="your account email"
        placeholderTextColor={COLORS.text.muted}
        autoCapitalize="none"
        keyboardType="email-address"
        style={styles.input}
      />

      <HapticPressable style={styles.primaryBtn} onPress={handleResend} disabled={isResending}>
        <Text style={styles.primaryText}>
          {isResending ? 'RESENDING...' : 'RESEND VERIFICATION EMAIL'}
        </Text>
      </HapticPressable>

      <HapticPressable
        style={styles.secondaryBtn}
        onPress={() => router.replace('/(auth)/email-sign-in')}
      >
        <Text style={styles.secondaryText}>I already verified, continue to sign in</Text>
      </HapticPressable>

      <HapticPressable
        accessibilityLabel="Skip verification and continue as guest"
        style={styles.ghostBtn}
        onPress={() => {
          continueAsGuest();
          router.replace('/(tabs)');
        }}
      >
        <Text style={styles.ghostText}>Skip for now</Text>
      </HapticPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
    paddingHorizontal: SPACING.xl,
    gap: SPACING.md,
  },
  title: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
  },
  sub: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  input: {
    height: 52,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    color: COLORS.text.primary,
    paddingHorizontal: SPACING.md,
    fontSize: TYPOGRAPHY.sizes.body,
    marginTop: SPACING.sm,
  },
  primaryBtn: {
    height: 54,
    borderRadius: RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.brand.gold,
    marginTop: SPACING.sm,
  },
  primaryText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.bg.secondary,
  },
  secondaryText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
  },
  ghostBtn: { alignItems: 'center', paddingVertical: SPACING.sm },
  ghostText: { color: COLORS.text.muted, fontSize: TYPOGRAPHY.sizes.small, fontWeight: '700' },
});
