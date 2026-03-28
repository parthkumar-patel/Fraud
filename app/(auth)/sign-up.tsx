import { useState } from 'react';
import { View, Text, StyleSheet, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPin, GraduationCap } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '@/constants/tokens';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { AuthEvents, track } from '@/lib/analytics';

function GoogleIcon() {
  return (
    <View style={ssoStyles.iconWrapper}>
      <View style={ssoStyles.googleIconBg}>
        {/* G — rendered with Text since we can't use SVG inline here */}
        <Text style={ssoStyles.googleLetter}>G</Text>
      </View>
    </View>
  );
}

function AppleIcon() {
  return (
    <View style={ssoStyles.iconWrapper}>
      <View style={ssoStyles.appleIconBg}>
        <Text style={ssoStyles.appleLetter}></Text>
      </View>
    </View>
  );
}

const ssoStyles = StyleSheet.create({
  iconWrapper: { marginRight: SPACING.sm },
  googleIconBg: {
    width: 36,
    height: 36,
    backgroundColor: COLORS.ui.white,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleLetter: { fontSize: 18, fontWeight: '700', color: COLORS.ui.googleBlue },
  appleIconBg: {
    width: 36,
    height: 36,
    backgroundColor: COLORS.ui.black,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appleLetter: { fontSize: 20, color: COLORS.ui.white },
});

export default function SignUpScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { pendingAuthActionPath, setPendingAuthActionPath } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);

  // Google sign-in uses OAuth — async is needed for supabase call
  async function handleGoogleSignIn() {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: 'fraud:///(onboarding)/intro',
          queryParams: { prompt: 'select_account' },
        },
      });
      if (error) throw error;
      track(AuthEvents.signInSuccess, { method: 'google' });
    } catch (err) {
      track(AuthEvents.signInFailed, {
        method: 'google',
        details: err instanceof Error ? err.message : 'unknown',
      });
      Alert.alert('Sign in failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleAppleSignIn() {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'apple',
        options: { redirectTo: 'fraud:///(onboarding)/intro' },
      });
      if (error) throw error;
      track(AuthEvents.signInSuccess, { method: 'apple' });
    } catch (err) {
      track(AuthEvents.signInFailed, {
        method: 'apple',
        details: err instanceof Error ? err.message : 'unknown',
      });
      Alert.alert('Sign in failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  function handleEmailSignUp() {
    router.push('/(auth)/email-sign-up');
  }

  function handleEmailSignIn() {
    router.push('/(auth)/email-sign-in');
  }

  function handleAuthChoice() {
    setPendingAuthActionPath(null);
    router.push('/(auth)/auth-choice');
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Top accent gradient bar */}
      <LinearGradient
        colors={[COLORS.brand.gold, COLORS.brand.red]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.accentBar}
      />

      <View style={styles.inner}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.authPill}>
            <Text style={styles.authPillText}>AUTH ACCESS</Text>
          </View>
          <Text style={styles.headerTitle}>Sign In or Create Account</Text>
          <Text style={styles.headerSub}>
            {"Rec North Rivals • Vancouver's Elite Fitness Underground"}
          </Text>
        </View>

        {/* Avatar ring illustration */}
        <View style={styles.illustrationContainer}>
          <View style={styles.bgGlow} />
          <View style={styles.ringOuter}>
            <View style={styles.ringInner}>
              <View style={styles.avatarCenter}>
                <View style={styles.avatarCenterInner} />
              </View>
            </View>
          </View>
          {/* Floating avatars */}
          <View style={[styles.floatingAvatar, styles.floatingTopRight]} />
          <View style={[styles.floatingAvatar, styles.floatingBottomLeft]} />
          <View style={[styles.floatingAvatar, styles.floatingMidLeft]} />
        </View>

        {/* Auth buttons */}
        <View style={styles.buttonsContainer}>
          <HapticPressable
            feedbackType="medium"
            style={[styles.ssoButton, isLoading && styles.disabled]}
            onPress={handleGoogleSignIn}
            disabled={isLoading}
          >
            <GoogleIcon />
            <Text style={styles.ssoText}>SIGN IN WITH GOOGLE</Text>
          </HapticPressable>

          {Platform.OS === 'ios' && (
            <HapticPressable
              feedbackType="medium"
              style={[styles.ssoButton, styles.appleButton, isLoading && styles.disabled]}
              onPress={handleAppleSignIn}
              disabled={isLoading}
            >
              <AppleIcon />
              <Text style={styles.ssoText}>SIGN IN WITH APPLE</Text>
            </HapticPressable>
          )}

          <HapticPressable
            feedbackType="light"
            style={[styles.ubcButton, isLoading && styles.disabled]}
            onPress={handleEmailSignUp}
            disabled={isLoading}
          >
            <View style={styles.ubcIconBg}>
              <GraduationCap color={COLORS.brand.gold} size={20} strokeWidth={2} />
            </View>
            <Text style={styles.ubcText}>CREATE ACCOUNT WITH EMAIL</Text>
          </HapticPressable>

          <HapticPressable style={styles.signInBtn} onPress={handleEmailSignIn}>
            <Text style={styles.signInText}>Already have an account? Sign in with email</Text>
          </HapticPressable>

          {pendingAuthActionPath ? (
            <Text style={styles.returnLabel}>
              After auth, we will return you to your previous action.
            </Text>
          ) : (
            <HapticPressable style={styles.signInBtn} onPress={handleAuthChoice}>
              <Text style={styles.signInText}>Back to all auth options</Text>
            </HapticPressable>
          )}
        </View>

        {/* Footer notice */}
        <View style={[styles.footerNotice, { paddingBottom: insets.bottom + SPACING.lg }]}>
          <MapPin color={COLORS.brand.green} size={14} />
          <Text style={styles.footerText}>Auto-detects Rec North geofence • 4,209 members</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
  },
  accentBar: {
    height: 3,
    width: '100%',
    opacity: 0.6,
  },
  inner: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xl,
  },
  header: {
    alignItems: 'center',
    gap: SPACING.sm,
    width: '100%',
  },
  authPill: {
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.bg.secondary,
  },
  authPillText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.sizes.h1,
    fontWeight: '900',
    fontStyle: 'italic',
    color: COLORS.brand.gold,
    textTransform: 'uppercase',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  headerSub: {
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '700',
    color: COLORS.text.secondary,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  illustrationContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 220,
    height: 220,
  },
  bgGlow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: COLORS.ui.overlayBlue30,
  },
  ringOuter: {
    width: 192,
    height: 192,
    borderRadius: 96,
    padding: 4,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringInner: {
    flex: 1,
    width: '100%',
    borderRadius: 96,
    backgroundColor: COLORS.bg.primary,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCenter: {
    flex: 1,
    width: '100%',
    borderRadius: 80,
    backgroundColor: COLORS.ui.overlayGreen10,
    borderWidth: 2,
    borderColor: COLORS.ui.overlayGreen50,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCenterInner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.bg.elevated,
    opacity: 0.6,
  },
  floatingAvatar: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: COLORS.bg.primary,
    backgroundColor: COLORS.bg.elevated,
  },
  floatingTopRight: {
    width: 48,
    height: 48,
    top: 8,
    right: 8,
  },
  floatingBottomLeft: {
    width: 56,
    height: 56,
    bottom: 8,
    left: 8,
  },
  floatingMidLeft: {
    width: 40,
    height: 40,
    top: '50%',
    left: 0,
    transform: [{ translateY: -20 }],
    opacity: 0.8,
  },
  buttonsContainer: {
    width: '100%',
    gap: SPACING.md,
  },
  ssoButton: {
    height: 60,
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    borderRadius: RADIUS.xl,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
  },
  appleButton: {
    backgroundColor: COLORS.bg.secondary,
  },
  ssoText: {
    flex: 1,
    textAlign: 'center',
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
    color: COLORS.text.primary,
    letterSpacing: -0.3,
  },
  ubcButton: {
    height: 60,
    backgroundColor: COLORS.ui.overlayBlue40,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    borderRadius: RADIUS.xl,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
  },
  ubcIconBg: {
    width: 36,
    height: 36,
    backgroundColor: COLORS.brand.blue,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  ubcText: {
    flex: 1,
    textAlign: 'center',
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
    color: COLORS.brand.gold,
    letterSpacing: -0.3,
  },
  footerNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  footerText: {
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '700',
    color: COLORS.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  disabled: {
    opacity: 0.5,
  },
  signInBtn: {
    alignSelf: 'center',
    paddingVertical: SPACING.sm,
  },
  signInText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
    textAlign: 'center',
  },
  returnLabel: {
    color: COLORS.brand.green,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.4,
  },
});
