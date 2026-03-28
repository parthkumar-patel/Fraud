import { useEffect } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Mail, UserRound } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '@/constants/tokens';
import { useAuthStore } from '@/store/authStore';
import { AuthEvents, track } from '@/lib/analytics';

export default function AuthChoiceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { continueAsGuest } = useAuthStore();

  useEffect(() => {
    track(AuthEvents.authChoiceViewed);
  }, []);

  function handleGuest() {
    track(AuthEvents.guestEntered, { source: 'auth_choice' });
    continueAsGuest();
    router.replace('/(tabs)');
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <HapticPressable style={styles.backBtn} onPress={() => router.back()}>
        <ArrowLeft color={COLORS.text.secondary} size={24} />
      </HapticPressable>

      <View style={styles.content}>
        <Text style={styles.title}>Choose how to continue</Text>
        <Text style={styles.subtitle}>
          Start fast with Google, use email, or explore as a guest before committing.
        </Text>

        <HapticPressable
          style={styles.primaryBtn}
          onPress={() => {
            track(AuthEvents.authChoiceSelected, { option: 'google' });
            router.push('/(auth)/sign-up');
          }}
        >
          <Text style={styles.primaryText}>Continue with Google</Text>
        </HapticPressable>

        <HapticPressable
          style={styles.secondaryBtn}
          onPress={() => {
            track(AuthEvents.authChoiceSelected, { option: 'email_sign_in' });
            router.push('/(auth)/email-sign-in');
          }}
        >
          <Mail color={COLORS.text.primary} size={18} />
          <Text style={styles.secondaryText}>Sign in with email</Text>
        </HapticPressable>

        <HapticPressable
          style={styles.secondaryBtn}
          onPress={() => {
            track(AuthEvents.authChoiceSelected, { option: 'email_sign_up' });
            router.push('/(auth)/email-sign-up');
          }}
        >
          <UserRound color={COLORS.text.primary} size={18} />
          <Text style={styles.secondaryText}>Create account with email</Text>
        </HapticPressable>

        {Platform.OS === 'ios' ? (
          <Text style={styles.helperText}>Apple Sign-In is available inside the next screen.</Text>
        ) : null}

        <HapticPressable style={styles.guestBtn} onPress={handleGuest}>
          <Text style={styles.guestText}>Continue as guest</Text>
        </HapticPressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
    paddingHorizontal: SPACING.xl,
  },
  backBtn: {
    alignSelf: 'flex-start',
    marginTop: SPACING.md,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: SPACING.md,
  },
  title: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
  },
  subtitle: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.body,
    marginBottom: SPACING.md,
    lineHeight: 22,
  },
  primaryBtn: {
    height: 56,
    borderRadius: RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.brand.gold,
  },
  primaryText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
  },
  secondaryBtn: {
    height: 54,
    borderRadius: RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
  },
  secondaryText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '700',
  },
  helperText: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    textAlign: 'center',
  },
  guestBtn: {
    marginTop: SPACING.md,
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  guestText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
  },
});
