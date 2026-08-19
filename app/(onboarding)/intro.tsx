import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, ShieldCheck, Trophy } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useAuthStore } from '@/store/authStore';
import { persistOnboardingStep } from '@/lib/onboarding';

const CARDS = [
  {
    title: 'Proof photo loop',
    description:
      'Start a timer inside the zone, capture proof photos on camera, and keep every session visible to the pack.',
    icon: Camera,
  },
  {
    title: 'Anti-fraud trust layer',
    description:
      'Consistency strengthens rank. Misses, suspicious patterns, and weak proof show up fast.',
    icon: ShieldCheck,
  },
  {
    title: 'Compete with receipts',
    description:
      'The best profiles stack verified sessions, captions, and challenge momentum instead of excuses.',
    icon: Trophy,
  },
];

export default function IntroOnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, setOnboardingStep } = useAuthStore();
  const [index, setIndex] = useState(0);
  const card = useMemo(
    () =>
      CARDS[index] ??
      CARDS[0] ?? {
        title: 'Welcome',
        description: 'Let us get you set up.',
        icon: Camera,
      },
    [index],
  );

  useEffect(() => {
    setOnboardingStep('intro');
    if (!user?.id) return;
    void persistOnboardingStep(user.id, 'intro');
  }, [setOnboardingStep, user?.id]);

  function finish() {
    router.replace('/(onboarding)/permissions-primer');
  }

  function handleNext() {
    if (index >= CARDS.length - 1) {
      finish();
      return;
    }
    setIndex((curr) => curr + 1);
  }

  const Icon = card.icon;

  return (
    <View style={[styles.container, { paddingTop: insets.top + SPACING.lg }]}>
      <View style={styles.main}>
        <View style={styles.header}>
          <Text style={styles.badge}>
            Onboarding {index + 1}/{CARDS.length}
          </Text>
          <View style={styles.progressRow}>
            {CARDS.map((_, cardIndex) => (
              <View
                key={`progress-${cardIndex}`}
                style={[styles.progressDot, cardIndex === index && styles.progressDotActive]}
              />
            ))}
          </View>
        </View>

        <View style={styles.heroCard}>
          <View style={styles.iconWrap}>
            <Icon color={COLORS.brand.gold} size={24} strokeWidth={2} />
          </View>
          <Text style={styles.title}>{card.title}</Text>
          <Text style={styles.description}>{card.description}</Text>

          <View style={styles.miniChecklist}>
            <Text style={styles.miniItem}>• Zone entry has to be real.</Text>
            <Text style={styles.miniItem}>• Timed proof beats random uploads.</Text>
            <Text style={styles.miniItem}>• Your profile should earn trust.</Text>
          </View>
        </View>
      </View>

      <View style={styles.row}>
        <HapticPressable style={styles.ghostBtn} onPress={finish}>
          <Text style={styles.ghostText}>Skip overview</Text>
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
    paddingBottom: SPACING.xl,
    justifyContent: 'space-between',
  },
  header: {
    gap: SPACING.md,
  },
  main: {
    gap: SPACING.xl,
  },
  badge: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.6,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 8,
  },
  progressDot: {
    flex: 1,
    height: 4,
    borderRadius: 999,
    backgroundColor: COLORS.bg.secondary,
  },
  progressDotActive: {
    backgroundColor: COLORS.brand.gold,
  },
  heroCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.xl,
    gap: SPACING.lg,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.ui.overlayGold20,
  },
  title: {
    color: COLORS.text.primary,
    fontSize: 40,
    fontWeight: '900',
    lineHeight: 42,
    textTransform: 'uppercase',
    letterSpacing: -1,
  },
  description: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.body,
    lineHeight: 26,
  },
  miniChecklist: {
    gap: SPACING.sm,
    paddingTop: SPACING.sm,
  },
  miniItem: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 22,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  ghostBtn: {
    flex: 1,
    height: 54,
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
    height: 54,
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
