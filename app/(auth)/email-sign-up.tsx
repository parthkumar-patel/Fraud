import { useState } from 'react';
import {
  Text,
  TextInput,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '@/constants/tokens';
import { supabase } from '@/lib/supabase';

export default function EmailSignUpScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSignUp() {
    if (!email || !password) {
      Alert.alert('Missing fields', 'Please fill in both email and password.');
      return;
    }
    if (!email.endsWith('@student.ubc.ca') && !email.endsWith('@ubc.ca')) {
      Alert.alert('UBC email required', 'Please use your @student.ubc.ca or @ubc.ca email.');
      return;
    }
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      Alert.alert('Check your inbox', 'We sent you a confirmation email. Verify to continue.');
    } catch (err) {
      Alert.alert('Sign up failed', err instanceof Error ? err.message : 'Please try again.');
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

        <Text style={styles.title}>UBC Email Sign Up</Text>
        <Text style={styles.sub}>Use your @student.ubc.ca or @ubc.ca address</Text>

        <TextInput
          style={styles.input}
          placeholder="you@student.ubc.ca"
          placeholderTextColor={COLORS.text.muted}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
        />

        <TextInput
          style={styles.input}
          placeholder="Password (min 8 characters)"
          placeholderTextColor={COLORS.text.muted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
        />

        <HapticPressable
          feedbackType="medium"
          style={[styles.submitBtn, isLoading && styles.disabled]}
          onPress={handleSignUp}
          disabled={isLoading}
        >
          <Text style={styles.submitText}>
            {isLoading ? 'CREATING ACCOUNT…' : 'CREATE ACCOUNT'}
          </Text>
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
    marginBottom: SPACING.md,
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
