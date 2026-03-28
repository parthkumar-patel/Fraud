import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useAuthStore } from '@/store/authStore';

export default function WelcomeChecklistScreen() {
  const router = useRouter();
  const { completeOnboarding } = useAuthStore();

  function handleFinish() {
    completeOnboarding();
    router.replace('/(tabs)');
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Your first-week checklist</Text>

      <View style={styles.item}>
        <Text style={styles.itemBullet}>1.</Text>
        <Text style={styles.itemText}>Join or create your first challenge pack.</Text>
      </View>
      <View style={styles.item}>
        <Text style={styles.itemBullet}>2.</Text>
        <Text style={styles.itemText}>Complete your first verified session.</Text>
      </View>
      <View style={styles.item}>
        <Text style={styles.itemBullet}>3.</Text>
        <Text style={styles.itemText}>Verify email in Profile to unlock bonus XP.</Text>
      </View>

      <HapticPressable style={styles.primaryBtn} onPress={handleFinish}>
        <Text style={styles.primaryText}>Enter dashboard</Text>
      </HapticPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
    paddingHorizontal: SPACING.xl,
    justifyContent: 'center',
    gap: SPACING.md,
  },
  title: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
    marginBottom: SPACING.md,
  },
  item: { flexDirection: 'row', gap: SPACING.sm, alignItems: 'flex-start' },
  itemBullet: { color: COLORS.brand.gold, fontSize: TYPOGRAPHY.sizes.body, fontWeight: '900' },
  itemText: {
    flex: 1,
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 22,
  },
  primaryBtn: {
    marginTop: SPACING.lg,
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
