import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';

export default function PermissionsPrimerScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Before you start</Text>
      <Text style={styles.sub}>
        We request camera and location only when needed for live proof and geofence checks.
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Camera</Text>
        <Text style={styles.cardBody}>Required only during proof capture.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Location</Text>
        <Text style={styles.cardBody}>Required to validate challenge zone presence.</Text>
      </View>

      <HapticPressable
        style={styles.primaryBtn}
        onPress={() => router.replace('/(onboarding)/welcome-checklist')}
      >
        <Text style={styles.primaryText}>Got it</Text>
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
  },
  sub: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  card: {
    borderWidth: 1,
    borderColor: COLORS.border.default,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  cardTitle: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '800',
  },
  cardBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
  },
  primaryBtn: {
    marginTop: SPACING.md,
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
