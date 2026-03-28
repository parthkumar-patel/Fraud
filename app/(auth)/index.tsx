import { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '@/constants/tokens';
import { useAuthStore } from '@/store/authStore';
import { AuthEvents, track } from '@/lib/analytics';

export default function SplashScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { continueAsGuest } = useAuthStore();

  useEffect(() => {
    track(AuthEvents.splashImpression);
  }, []);

  function handleLogIn() {
    router.push('/(auth)/auth-choice');
  }

  function handleGuestMode() {
    track(AuthEvents.guestEntered, { source: 'splash' });
    continueAsGuest();
    router.replace('/(tabs)');
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Ambient glow */}
      <View style={styles.glowOrb} />

      {/* Main content */}
      <View style={styles.content}>
        {/* Brand identity */}
        <View style={styles.brandBlock}>
          <Text style={styles.heroText}>FRAUD</Text>
          <Text style={styles.tagline}>{"Don't be the fraud."}</Text>
        </View>

        {/* Stats teaser */}
        <View style={styles.statsRow}>
          <View style={styles.statChip}>
            <Text style={styles.statLabel}>STREAK</Text>
            <Text style={styles.statValue}>12 DAYS</Text>
          </View>
          <View style={[styles.statChip, styles.statChipRight]}>
            <Text style={styles.statLabel}>FRAUD RISK</Text>
            <Text style={styles.statValue}>LOW</Text>
          </View>
        </View>
      </View>

      {/* Footer actions */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + SPACING.lg }]}>
        {/* Social proof pill */}
        <View style={styles.socialProofPill}>
          <View style={styles.avatarStack}>
            <View style={[styles.avatarCircle, styles.avatarCircle1]} />
            <View style={[styles.avatarCircle, styles.avatarCircle2]} />
            <View style={[styles.avatarCircle, styles.avatarCircle3]} />
          </View>
          <Text style={styles.socialProofText}>
            Join <Text style={styles.socialProofHighlight}>4,209</Text> people grinding today
          </Text>
        </View>

        {/* Primary CTA */}
        <HapticPressable
          feedbackType="medium"
          style={styles.ctaButton}
          onPress={() => router.push('/(auth)/auth-choice')}
        >
          <LinearGradient
            colors={[COLORS.brand.gold, COLORS.brand.goldLight]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.ctaGradient}
          >
            <Text style={styles.ctaText}>START GRINDING</Text>
            <ArrowRight color={COLORS.text.inverse} size={22} strokeWidth={2.5} />
          </LinearGradient>
        </HapticPressable>

        {/* Secondary action */}
        <HapticPressable feedbackType="light" onPress={handleLogIn} style={styles.logInBtn}>
          <Text style={styles.logInText}>Already a member? Log In</Text>
        </HapticPressable>

        <HapticPressable feedbackType="light" onPress={handleGuestMode} style={styles.guestBtn}>
          <Text style={styles.guestText}>Continue as Guest</Text>
        </HapticPressable>

        {/* Micro footnote */}
        <Text style={styles.footnote}>Auto-detects Rec North geofence</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
  },
  glowOrb: {
    position: 'absolute',
    top: '40%',
    left: '50%',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: COLORS.brand.goldGlow,
    transform: [{ translateX: -160 }, { translateY: -160 }],
    // Simulating blur by using very low opacity large element
    opacity: 0.4,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xl,
    paddingHorizontal: SPACING.lg,
  },
  brandBlock: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  heroText: {
    fontSize: 72,
    fontWeight: '900',
    fontStyle: 'italic',
    color: COLORS.text.primary,
    letterSpacing: -2,
    lineHeight: 76,
  },
  tagline: {
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
    color: COLORS.brand.gold,
    letterSpacing: 4,
    textTransform: 'uppercase',
    opacity: 0.9,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    opacity: 0.4,
  },
  statChip: {
    flex: 1,
    height: 6,
    backgroundColor: COLORS.bg.elevated,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    flexDirection: 'row',
  },
  statChipRight: {},
  statLabel: {
    fontSize: 8,
    color: COLORS.text.muted,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    display: 'none',
  },
  statValue: {
    fontSize: 8,
    color: COLORS.brand.gold,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    display: 'none',
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
    alignItems: 'center',
    width: '100%',
  },
  socialProofPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.bg.secondary,
  },
  avatarStack: {
    flexDirection: 'row',
  },
  avatarCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.bg.primary,
    backgroundColor: COLORS.bg.elevated,
  },
  avatarCircle1: { zIndex: 3 },
  avatarCircle2: { marginLeft: -8, zIndex: 2 },
  avatarCircle3: { marginLeft: -8, zIndex: 1 },
  socialProofText: {
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '700',
    color: COLORS.text.secondary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  socialProofHighlight: {
    color: COLORS.text.primary,
    fontWeight: '900',
  },
  ctaButton: {
    width: '100%',
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
  },
  ctaGradient: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.xl,
  },
  ctaText: {
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    fontStyle: 'italic',
    color: COLORS.text.inverse,
    letterSpacing: -0.5,
    textTransform: 'uppercase',
  },
  logInBtn: {
    paddingVertical: SPACING.sm,
  },
  logInText: {
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '700',
    color: COLORS.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  footnote: {
    fontSize: TYPOGRAPHY.sizes.micro,
    color: COLORS.text.muted,
    letterSpacing: 0.5,
  },
  guestBtn: {
    paddingVertical: SPACING.xs,
  },
  guestText: {
    fontSize: TYPOGRAPHY.sizes.small,
    color: COLORS.text.secondary,
    fontWeight: '700',
  },
});
