import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { AuthEvents, track } from '@/lib/analytics';

const TEST_EMAIL = 'test@ubc.ca';
const TEST_PASSWORD = 'Test-parth1!';

export default function EmailSignInScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { pendingAuthActionPath, setPendingAuthActionPath } = useAuthStore();
  const [email, setEmail] = useState(TEST_EMAIL);
  const [password, setPassword] = useState(TEST_PASSWORD);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const normalizedEmail = email.trim().toLowerCase();
  const isTestEmail = normalizedEmail === TEST_EMAIL;

  async function handleSignIn() {
    const normalizedPassword =
      password === 'test-parth' || (!password && isTestEmail) ? TEST_PASSWORD : password;
    setMessage(null);

    if (!normalizedEmail) {
      setMessage('Please enter your email.');
      return;
    }

    if (!normalizedPassword) {
      setMessage('Please fill in both email and password.');
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password: normalizedPassword,
      });

      if (error) throw error;
      track(AuthEvents.signInSuccess, { method: 'email' });
      const returnPath = pendingAuthActionPath;
      setPendingAuthActionPath(null);
      router.replace((returnPath ?? '/(onboarding)/intro') as never);
    } catch (error) {
      const details = error instanceof Error ? error.message : 'Please try again.';
      track(AuthEvents.signInFailed, { method: 'email', details });
      setMessage(details);
      Alert.alert('Sign in failed', details);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleForgotPassword() {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setMessage('Enter your email first, then tap forgot password.');
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: 'fraud:///(auth)/reset-password',
    });

    if (error) {
      track(AuthEvents.signInFailed, { method: 'email_reset', details: error.message });
      Alert.alert('Unable to send reset link', error.message);
      return;
    }
    router.push('/(auth)/forgot-password');
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <HapticPressable style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft color={COLORS.text.secondary} size={24} />
        </HapticPressable>

        <Text style={styles.title}>Sign in with email</Text>
        <Text style={styles.sub}>
          {isTestEmail
            ? 'Test mode enabled for test@ubc.ca. Password is auto-filled internally.'
            : 'Use your account email and password.'}
        </Text>

        <TextInput
          style={styles.input}
          placeholder="you@example.com"
          placeholderTextColor={COLORS.text.muted}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          value={email}
          onChangeText={setEmail}
        />

        {isTestEmail ? null : (
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor={COLORS.text.muted}
            autoCapitalize="none"
            autoComplete="password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        )}

        {message ? <Text style={styles.message}>{message}</Text> : null}

        <HapticPressable
          feedbackType="medium"
          style={[styles.submitBtn, isLoading && styles.disabled]}
          onPress={handleSignIn}
          disabled={isLoading}
        >
          <Text style={styles.submitText}>{isLoading ? 'SIGNING IN...' : 'SIGN IN'}</Text>
        </HapticPressable>

        <HapticPressable feedbackType="light" style={styles.textBtn} onPress={handleForgotPassword}>
          <Text style={styles.textBtnLabel}>Forgot password?</Text>
        </HapticPressable>

        <View style={styles.footer}>
          <Text style={styles.footerText}>No account yet?</Text>
          <HapticPressable onPress={() => router.push('/(auth)/email-sign-up')}>
            <Text style={styles.footerLink}>Create one</Text>
          </HapticPressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg.primary },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xxl,
    gap: SPACING.md,
  },
  backBtn: { alignSelf: 'flex-start', marginBottom: SPACING.lg },
  title: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
  },
  sub: { color: COLORS.text.muted, fontSize: TYPOGRAPHY.sizes.small, marginBottom: SPACING.md },
  input: {
    height: 52,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    color: COLORS.text.primary,
    paddingHorizontal: SPACING.md,
    fontSize: TYPOGRAPHY.sizes.body,
  },
  message: {
    color: COLORS.brand.red,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
  },
  submitBtn: {
    height: 56,
    borderRadius: RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.brand.gold,
    marginTop: SPACING.sm,
  },
  submitText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
    letterSpacing: 1,
  },
  disabled: { opacity: 0.5 },
  textBtn: { alignSelf: 'center', paddingVertical: SPACING.sm },
  textBtnLabel: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  footerText: { color: COLORS.text.muted, fontSize: TYPOGRAPHY.sizes.small },
  footerLink: { color: COLORS.brand.gold, fontSize: TYPOGRAPHY.sizes.small, fontWeight: '800' },
});
