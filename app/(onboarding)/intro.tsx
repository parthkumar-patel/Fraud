import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useAuthStore } from '@/store/authStore';

const CARDS = [
  {
    title: 'Live proof loop',
    description:
      'FRAUD validates sessions with geofence + timed camera proof so challenge outcomes stay fair.',
  },
  {
    title: 'Anti-fraud trust layer',
    description:
      'Verified consistency boosts credibility while flagged behavior affects status and rank.',
  },
  {
    title: 'Verification bonus',
    description:
      'Verify your email in profile to unlock bonus XP and a trust badge visible across social surfaces.',
  },
];

export default function IntroOnboardingScreen() {
  const router = useRouter();
  const { completeOnboarding } = useAuthStore();
  const [index, setIndex] = useState(0);
  const card = useMemo(
    () => CARDS[index] ?? CARDS[0] ?? { title: 'Welcome', description: 'Let us get you set up.' },
    [index],
  );

  function finish() {
    completeOnboarding();
    router.replace('/(onboarding)/permissions-primer');
  }

  function handleNext() {
    if (index >= CARDS.length - 1) {
      finish();
      return;
    }
    setIndex((curr) => curr + 1);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.badge}>
        Onboarding {index + 1}/{CARDS.length}
      </Text>
      <Text style={styles.title}>{card.title}</Text>
      <Text style={styles.description}>{card.description}</Text>

      <View style={styles.row}>
        <HapticPressable style={styles.ghostBtn} onPress={finish}>
          <Text style={styles.ghostText}>Skip</Text>
        </HapticPressable>
        <HapticPressable style={styles.primaryBtn} onPress={handleNext}>
          <Text style={styles.primaryText}>{index >= CARDS.length - 1 ? 'Continue' : 'Next'}</Text>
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
    justifyContent: 'center',
    gap: SPACING.lg,
  },
  badge: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  title: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h1,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  description: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.body,
    lineHeight: 24,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  ghostBtn: {
    flex: 1,
    height: 52,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '700',
  },
  primaryBtn: {
    flex: 1,
    height: 52,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
  },
});
