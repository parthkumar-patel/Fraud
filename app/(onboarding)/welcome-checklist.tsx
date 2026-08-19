import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2 } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useAuthStore } from '@/store/authStore';
import { markOnboardingCompleted, persistOnboardingStep } from '@/lib/onboarding';

const CHECKLIST = [
  'Join or create your first challenge pack.',
  'Complete your first verified session.',
  'Verify your email to unlock bonus XP.',
];

export default function WelcomeChecklistScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, completeOnboarding, setOnboardingStep, pendingAuthActionPath } = useAuthStore();
  const [isFinishing, setIsFinishing] = useState(false);

  useEffect(() => {
    setOnboardingStep('welcome-checklist');
    if (!user?.id) return;
    void persistOnboardingStep(user.id, 'welcome-checklist');
  }, [setOnboardingStep, user?.id]);

  async function finishOnboarding(destination: '/(tabs)' | '/(tabs)/me') {
    try {
      setIsFinishing(true);

      if (user?.id) {
        await markOnboardingCompleted(user.id);
      }

      completeOnboarding();
      const nextPath = pendingAuthActionPath ?? destination;
      router.replace(nextPath as never);
    } catch (error) {
      Alert.alert(
        'Unable to finish setup',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setIsFinishing(false);
    }
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + SPACING.lg }]}>
      <View style={styles.hero}>
        <Text style={styles.kicker}>Ready to land</Text>
        <Text style={styles.title}>Your first-week checklist</Text>
        <Text style={styles.sub}>
          These three moves get the app feeling real fast and set up the rest of your accountability
          loop.
        </Text>
      </View>

      <View style={styles.stack}>
        {CHECKLIST.map((item, index) => (
          <View key={item} style={styles.item}>
            <View style={styles.itemIcon}>
              <CheckCircle2 color={COLORS.brand.gold} size={18} strokeWidth={2} />
            </View>
            <View style={styles.itemCopy}>
              <Text style={styles.itemStep}>Step {index + 1}</Text>
              <Text style={styles.itemText}>{item}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.actions}>
        <HapticPressable
          style={styles.ghostBtn}
          onPress={() => void finishOnboarding('/(tabs)/me')}
          disabled={isFinishing}
        >
          <Text style={styles.ghostText}>Open profile first</Text>
        </HapticPressable>
        <HapticPressable
          style={[styles.primaryBtn, isFinishing && styles.disabled]}
          onPress={() => void finishOnboarding('/(tabs)')}
          disabled={isFinishing}
        >
          <Text style={styles.primaryText}>{isFinishing ? 'FINISHING...' : 'Enter dashboard'}</Text>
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
    gap: SPACING.lg,
  },
  hero: {
    gap: SPACING.sm,
  },
  kicker: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  title: {
    color: COLORS.text.primary,
    fontSize: 40,
    fontWeight: '900',
    letterSpacing: -1,
  },
  sub: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.body,
    lineHeight: 26,
  },
  stack: {
    gap: SPACING.md,
  },
  item: {
    borderWidth: 1,
    borderColor: COLORS.border.default,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.md,
    flexDirection: 'row',
    gap: SPACING.md,
  },
  itemIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.ui.overlayGold20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemCopy: {
    flex: 1,
    gap: SPACING.xs,
  },
  itemStep: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  itemText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '700',
    lineHeight: 24,
  },
  actions: {
    gap: SPACING.md,
  },
  ghostBtn: {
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
    height: 56,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.7,
  },
  primaryText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
  },
});
