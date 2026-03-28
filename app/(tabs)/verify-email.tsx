import { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { AuthEvents, track } from '@/lib/analytics';

const EMAIL_BONUS_XP = 150;

export default function VerifyEmailScreen() {
  const router = useRouter();
  const { user, isGuest } = useAuthStore();
  const [email, setEmail] = useState(user?.email ?? '');
  const [isSending, setIsSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const isVerified = !!user?.email_confirmed_at;

  async function sendVerification() {
    if (!email) {
      setMessage('Please enter an email.');
      return;
    }
    setIsSending(true);
    setMessage(null);

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: 'fraud:///(tabs)/verify-email' },
    });
    setIsSending(false);

    if (error) {
      setMessage(error.message);
      Alert.alert('Unable to send verification', error.message);
      return;
    }

    track(AuthEvents.emailVerifyResent, { email: email.trim().toLowerCase() });
    setMessage('Verification sent. Complete OTP/link, then return here.');
  }

  async function claimRewardIfVerified() {
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      Alert.alert('Unable to refresh status', error.message);
      return;
    }

    if (!data.user.email_confirmed_at) {
      Alert.alert('Not verified yet', 'Finish verification from your email and try again.');
      return;
    }

    const { error: rewardError } = await supabase.functions.invoke('award-xp', {
      body: { event_type: 'email_verified' },
    });
    if (rewardError) {
      Alert.alert('Verification updated', 'Email is verified. Reward will sync shortly.');
      return;
    }

    track(AuthEvents.emailVerifiedClaimed);
    Alert.alert('Reward unlocked', `Email verified. +${EMAIL_BONUS_XP} XP applied.`);
  }

  if (isGuest) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Verification available after sign-in</Text>
        <Text style={styles.sub}>
          Create an account to unlock trust badge and verification reward.
        </Text>
        <HapticPressable
          style={styles.primaryBtn}
          onPress={() => router.replace('/(auth)/auth-choice')}
        >
          <Text style={styles.primaryText}>Sign in or create account</Text>
        </HapticPressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Email verification center</Text>
      <Text style={styles.sub}>
        {isVerified
          ? 'Your email is already verified.'
          : `Verify email to unlock +${EMAIL_BONUS_XP} XP and trust badge.`}
      </Text>

      <TextInput
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="account email"
        placeholderTextColor={COLORS.text.muted}
        style={styles.input}
      />

      {message ? <Text style={styles.message}>{message}</Text> : null}

      <HapticPressable style={styles.secondaryBtn} onPress={sendVerification} disabled={isSending}>
        <Text style={styles.secondaryText}>
          {isSending ? 'SENDING...' : 'SEND / RESEND VERIFICATION'}
        </Text>
      </HapticPressable>

      <HapticPressable style={styles.primaryBtn} onPress={claimRewardIfVerified}>
        <Text style={styles.primaryText}>I verified, refresh + claim reward</Text>
      </HapticPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
    gap: SPACING.md,
  },
  title: { color: COLORS.text.primary, fontSize: TYPOGRAPHY.sizes.h2, fontWeight: '900' },
  sub: { color: COLORS.text.secondary, fontSize: TYPOGRAPHY.sizes.small, lineHeight: 20 },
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
  message: { color: COLORS.brand.green, fontSize: TYPOGRAPHY.sizes.small, fontWeight: '700' },
  primaryBtn: {
    height: 54,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: COLORS.text.inverse, fontSize: TYPOGRAPHY.sizes.small, fontWeight: '900' },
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
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
  },
});
