import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, MailCheck, Sparkles } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { getAuthErrorMessage } from '@/lib/authErrors';
import { queryKeys } from '@/lib/queryKeys';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { AuthEvents, track } from '@/lib/analytics';

const EMAIL_BONUS_XP = 150;

export default function VerifyEmailScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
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
      const friendlyMessage = getAuthErrorMessage(error, 'resend_verification');
      setMessage(friendlyMessage);
      Alert.alert('Unable to send verification', friendlyMessage);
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
    queryClient.invalidateQueries({ queryKey: ['ranks'] });
    queryClient.invalidateQueries({ queryKey: queryKeys.meProfile(user?.id) });
    queryClient.invalidateQueries({ queryKey: queryKeys.combatLog(user?.id) });
    Alert.alert('Reward unlocked', `Email verified. +${EMAIL_BONUS_XP} XP applied.`);
  }

  if (isGuest) {
    return (
      <View style={styles.guestContainer}>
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
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + SPACING.md }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <HapticPressable
          accessibilityLabel="Go back"
          feedbackType="light"
          style={styles.backBtn}
          onPress={() => router.back()}
        >
          <ArrowLeft color={COLORS.text.primary} size={20} strokeWidth={2} />
        </HapticPressable>
        <Text style={styles.headerTitle}>Verification</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.hero}>
        <View style={styles.heroBadge}>
          <MailCheck color={COLORS.brand.gold} size={18} strokeWidth={2} />
          <Text style={styles.heroBadgeText}>Trust upgrade</Text>
        </View>
        <Text style={styles.title}>Email verification center</Text>
        <Text style={styles.sub}>
          {isVerified
            ? 'Your email is already verified. Refresh here any time you want to resync rewards.'
            : `Verify your email to unlock +${EMAIL_BONUS_XP} XP and a visible trust badge.`}
        </Text>
      </View>

      <View style={styles.rewardCard}>
        <Sparkles color={COLORS.brand.gold} size={18} strokeWidth={2} />
        <Text style={styles.rewardCopy}>Verification bonus: +{EMAIL_BONUS_XP} XP</Text>
      </View>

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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
  },
  content: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
    gap: SPACING.md,
  },
  guestContainer: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
    gap: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  headerTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  headerSpacer: {
    width: 40,
  },
  hero: {
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayGold20,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
  },
  heroBadgeText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  title: {
    color: COLORS.text.primary,
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: -1,
  },
  sub: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.body,
    lineHeight: 24,
  },
  rewardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayGold20,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
  },
  rewardCopy: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
  },
  input: {
    height: 54,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    color: COLORS.text.primary,
    paddingHorizontal: SPACING.md,
    fontSize: TYPOGRAPHY.sizes.body,
  },
  message: {
    color: COLORS.brand.green,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
  },
  primaryBtn: {
    height: 56,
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
    height: 54,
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
