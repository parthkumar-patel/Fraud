import { useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '@/constants/tokens';
import { supabase } from '@/lib/supabase';
import { AuthEvents, track } from '@/lib/analytics';
import { useAuthStore } from '@/store/authStore';
import {
  SECONDARY_TEST_ACCOUNT_EMAIL,
  TEST_ACCOUNT_PASSWORD,
  formatTestAccountHint,
  isShortcutTestAccountEmail,
  normalizeAuthEmail,
} from '@/lib/testAccounts';

export default function EmailSignUpScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { pendingAuthActionPath, setPendingAuthActionPath } = useAuthStore();
  const emailInputRef = useRef<TextInput>(null);
  const [email, setEmail] = useState(SECONDARY_TEST_ACCOUNT_EMAIL);
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  function normalizeEmail(input: string) {
    return normalizeAuthEmail(input);
  }

  function isValidEmail(input: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input);
  }

  function isStrongPassword(input: string) {
    return (
      input.length >= 6 &&
      /[a-z]/.test(input) &&
      /[A-Z]/.test(input) &&
      /\d/.test(input) &&
      /[^A-Za-z0-9]/.test(input)
    );
  }

  const normalizedEmail = normalizeEmail(email);
  const isTestEmail = isShortcutTestAccountEmail(normalizedEmail);

  function switchToCustomEmail() {
    setEmail('');
    setPassword('');
    setAuthMessage(null);
    requestAnimationFrame(() => {
      emailInputRef.current?.focus();
    });
  }

  async function handleEmailAuth() {
    const normalizedPassword = isTestEmail ? TEST_ACCOUNT_PASSWORD : password;
    setAuthMessage(null);

    if (!normalizedEmail || !normalizedPassword) {
      setAuthMessage('Please fill in both email and password.');
      Alert.alert('Missing fields', 'Please fill in both email and password.');
      return;
    }
    if (!isValidEmail(normalizedEmail)) {
      setAuthMessage('Please enter a valid email address.');
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }
    if (!isTestEmail && !isStrongPassword(normalizedPassword)) {
      setAuthMessage(
        'Password must include uppercase, lowercase, number, and symbol (minimum 6 chars).',
      );
      Alert.alert(
        'Weak password',
        'Password must be at least 6 chars and include uppercase, lowercase, number, and symbol.',
      );
      return;
    }

    setIsLoading(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: normalizedPassword,
      });

      if (signUpError) throw signUpError;
      track(AuthEvents.signUpSuccess, { method: 'email' });

      if (isTestEmail) {
        if (!data.session) {
          const { error: signInError } = await supabase.auth.signInWithPassword({
            email: normalizedEmail,
            password: normalizedPassword,
          });
          if (signInError) throw signInError;
        }

        const returnPath = pendingAuthActionPath;
        setPendingAuthActionPath(null);
        router.replace((returnPath ?? '/(onboarding)/intro') as never);
        return;
      }

      Alert.alert(
        'Account created',
        'Check your email for the OTP/link (expires in about 1 hour), then sign in again.',
      );
      setAuthMessage('Account created. Confirm with OTP/link from email, then sign in again.');
      router.push('/(auth)/email-verify-pending');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Please try again.';
      track(AuthEvents.signUpFailed, { method: 'email', details: message });
      setAuthMessage(message);
      Alert.alert('Auth failed', message);
    } finally {
      setIsLoading(false);
    }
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

        <Text style={styles.title}>Email Sign Up</Text>
        <Text style={styles.sub}>Create your account with any email address.</Text>
        <Text style={styles.testHint}>
          Test presets: {formatTestAccountHint()} sign up instantly and skip password entry.
        </Text>

        {isTestEmail ? (
          <HapticPressable
            feedbackType="light"
            style={styles.quickLink}
            onPress={switchToCustomEmail}
          >
            <Text style={styles.quickLinkText}>Use another email</Text>
          </HapticPressable>
        ) : null}

        <TextInput
          ref={emailInputRef}
          style={styles.input}
          placeholder="you@example.com"
          placeholderTextColor={COLORS.text.muted}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          keyboardType="email-address"
          autoComplete="email"
          clearButtonMode="while-editing"
          selectTextOnFocus
          editable={!isLoading}
        />

        {isTestEmail ? null : (
          <TextInput
            style={styles.input}
            placeholder="Password (6+ with upper/lower/number/symbol)"
            placeholderTextColor={COLORS.text.muted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
          />
        )}

        {authMessage ? <Text style={styles.authMessage}>{authMessage}</Text> : null}

        <HapticPressable
          feedbackType="medium"
          style={[styles.submitBtn, isLoading && styles.disabled]}
          onPress={handleEmailAuth}
          disabled={isLoading}
        >
          <Text style={styles.submitText}>
            {isLoading ? 'CREATING ACCOUNT...' : 'CREATE ACCOUNT'}
          </Text>
        </HapticPressable>

        <HapticPressable
          style={styles.switchBtn}
          onPress={() => router.push('/(auth)/email-sign-in')}
        >
          <Text style={styles.switchText}>Already have an account? Sign in</Text>
        </HapticPressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xxl,
    gap: SPACING.md,
  },
  backBtn: {
    alignSelf: 'flex-start',
    marginBottom: SPACING.lg,
  },
  title: {
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
    color: COLORS.text.primary,
    letterSpacing: -0.5,
  },
  sub: {
    fontSize: TYPOGRAPHY.sizes.small,
    color: COLORS.text.muted,
  },
  testHint: {
    fontSize: TYPOGRAPHY.sizes.micro,
    color: COLORS.brand.gold,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: SPACING.md,
  },
  quickLink: {
    alignSelf: 'flex-start',
    marginTop: -SPACING.sm,
    marginBottom: SPACING.sm,
  },
  quickLinkText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  input: {
    height: 52,
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    fontSize: TYPOGRAPHY.sizes.body,
    color: COLORS.text.primary,
  },
  authMessage: {
    fontSize: TYPOGRAPHY.sizes.small,
    color: COLORS.brand.red,
    fontWeight: '700',
    lineHeight: 20,
  },
  switchBtn: {
    alignSelf: 'center',
    marginTop: SPACING.sm,
    paddingVertical: SPACING.sm,
  },
  switchText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
  },
  submitBtn: {
    height: 56,
    backgroundColor: COLORS.brand.gold,
    borderRadius: RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.md,
  },
  submitText: {
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
    color: COLORS.text.inverse,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  disabled: { opacity: 0.5 },
});
