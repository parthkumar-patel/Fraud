import { useState } from 'react';
import { View, Text, StyleSheet, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPin, GraduationCap } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '@/constants/tokens';
import { supabase } from '@/lib/supabase';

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
    backgroundColor: '#fff',
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleLetter: { fontSize: 18, fontWeight: '700', color: '#4285F4' },
  appleIconBg: {
    width: 36,
    height: 36,
    backgroundColor: '#000',
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appleLetter: { fontSize: 20, color: '#fff' },
});

export default function SignUpScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [isLoading, setIsLoading] = useState(false);

  // Google sign-in uses OAuth — async is needed for supabase call
  async function handleGoogleSignIn() {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: 'fraud:///(tabs)',
          queryParams: { prompt: 'select_account' },
        },
      });
      if (error) throw error;
    } catch (err) {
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
        options: { redirectTo: 'fraud:///(tabs)' },
      });
      if (error) throw error;
    } catch (err) {
      Alert.alert('Sign in failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  function handleUBCEmail() {
    router.push('/(auth)/email-sign-up');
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
          <Text style={styles.headerTitle}>Join Rec North Rivals</Text>
          <Text style={styles.headerSub}>{"Vancouver's Elite Fitness Underground"}</Text>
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
            <Text style={styles.ssoText}>CONTINUE WITH GOOGLE</Text>
          </HapticPressable>

          {Platform.OS === 'ios' && (
            <HapticPressable
              feedbackType="medium"
              style={[styles.ssoButton, styles.appleButton, isLoading && styles.disabled]}
              onPress={handleAppleSignIn}
              disabled={isLoading}
            >
              <AppleIcon />
              <Text style={styles.ssoText}>CONTINUE WITH APPLE</Text>
            </HapticPressable>
          )}

          <HapticPressable
            feedbackType="light"
            style={[styles.ubcButton, isLoading && styles.disabled]}
            onPress={handleUBCEmail}
            disabled={isLoading}
          >
            <View style={styles.ubcIconBg}>
              <GraduationCap color={COLORS.brand.gold} size={20} strokeWidth={2} />
            </View>
            <Text style={styles.ubcText}>USE UBC EMAIL</Text>
          </HapticPressable>
        </View>

        {/* Footer notice */}
        <View style={[styles.footerNotice, { paddingBottom: insets.bottom + SPACING.lg }]}>
          <MapPin color="#22c55e" size={14} />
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
  headerTitle: {
    fontSize: TYPOGRAPHY.sizes.h1,
    fontWeight: '900',
    fontStyle: 'italic',
    color: COLORS.brand.gold,
    textTransform: 'uppercase',
    letterSpacing: -0.5,
    textAlign: 'center',
    textShadowColor: 'rgba(230,168,23,0.4)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  headerSub: {
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
    color: COLORS.text.secondary,
    letterSpacing: 2,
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
    backgroundColor: 'rgba(0,33,69,0.3)',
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
    backgroundColor: 'rgba(61,214,140,0.1)',
    borderWidth: 2,
    borderColor: 'rgba(61,214,140,0.5)',
    shadowColor: '#22c55e',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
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
    shadowColor: COLORS.brand.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  floatingBottomLeft: {
    width: 56,
    height: 56,
    bottom: 8,
    left: 8,
    shadowColor: COLORS.brand.blue,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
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
    backgroundColor: 'rgba(0,33,69,0.4)',
    borderWidth: 1,
    borderColor: 'rgba(174,200,244,0.2)',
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
});
