import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';

interface BrandSplashScreenProps {
  bottomInset?: number;
  mode?: 'entry' | 'loading';
  onPrimaryPress?: () => void;
  onSecondaryPress?: () => void;
  onGuestPress?: () => void;
}

export function BrandSplashScreen({
  bottomInset = 0,
  mode = 'entry',
  onPrimaryPress,
  onSecondaryPress,
  onGuestPress,
}: BrandSplashScreenProps) {
  const isLoading = mode === 'loading';

  return (
    <View style={styles.container}>
      <View style={styles.glowOrb} />

      <View style={styles.content}>
        <View style={styles.brandBlock}>
          <Text style={styles.heroText}>FRAUD</Text>
          <Text style={styles.tagline}>{"Don't be the fraud."}</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statChip} />
          <View style={styles.statChip} />
        </View>
      </View>

      <View style={[styles.footer, { paddingBottom: bottomInset + SPACING.lg }]}>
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

        {isLoading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator color={COLORS.brand.gold} />
            <Text style={styles.loadingTitle}>Loading your dashboard</Text>
            <Text style={styles.loadingBody}>
              Restoring your session, syncing onboarding, and dropping you back into the app.
            </Text>
          </View>
        ) : (
          <>
            <HapticPressable
              feedbackType="medium"
              style={styles.ctaButton}
              onPress={onPrimaryPress}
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

            <HapticPressable
              feedbackType="light"
              onPress={onSecondaryPress}
              style={styles.logInBtn}
            >
              <Text style={styles.logInText}>Already a member? Log In</Text>
            </HapticPressable>

            <HapticPressable feedbackType="light" onPress={onGuestPress} style={styles.guestBtn}>
              <Text style={styles.guestText}>Continue as Guest</Text>
            </HapticPressable>
          </>
        )}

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
    width: 140,
    height: 6,
    backgroundColor: COLORS.bg.elevated,
    borderRadius: RADIUS.full,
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
  guestBtn: {
    paddingVertical: SPACING.xs,
  },
  guestText: {
    fontSize: TYPOGRAPHY.sizes.small,
    color: COLORS.text.secondary,
    fontWeight: '700',
  },
  loadingCard: {
    width: '100%',
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.bg.secondary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  loadingTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  loadingBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 22,
    textAlign: 'center',
  },
  footnote: {
    fontSize: TYPOGRAPHY.sizes.micro,
    color: COLORS.text.muted,
    letterSpacing: 0.5,
  },
});
