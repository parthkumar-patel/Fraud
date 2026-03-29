import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, MapPin } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';

export default function PermissionsPrimerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top + SPACING.lg }]}>
      <View style={styles.hero}>
        <Text style={styles.kicker}>Before you start</Text>
        <Text style={styles.title}>We only ask when proof needs it.</Text>
        <Text style={styles.sub}>
          Camera and location stay contextual. FRAUD asks for them only when live proof and zone
          validation actually need them.
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.iconWrap}>
          <Camera color={COLORS.brand.gold} size={20} strokeWidth={2} />
        </View>
        <View style={styles.cardCopy}>
          <Text style={styles.cardTitle}>Camera</Text>
          <Text style={styles.cardBody}>
            Used when you capture live proof during a workout session.
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.iconWrap}>
          <MapPin color={COLORS.brand.gold} size={20} strokeWidth={2} />
        </View>
        <View style={styles.cardCopy}>
          <Text style={styles.cardTitle}>Location</Text>
          <Text style={styles.cardBody}>
            Used to confirm you are actually inside the challenge zone.
          </Text>
        </View>
      </View>

      <HapticPressable
        style={styles.primaryBtn}
        onPress={() => router.replace('/(onboarding)/welcome-checklist')}
      >
        <Text style={styles.primaryText}>Sounds good</Text>
      </HapticPressable>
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
    gap: SPACING.md,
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
  card: {
    borderWidth: 1,
    borderColor: COLORS.border.default,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.lg,
    gap: SPACING.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.ui.overlayGold20,
  },
  cardCopy: {
    flex: 1,
    gap: SPACING.xs,
  },
  cardTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '800',
  },
  cardBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 22,
  },
  primaryBtn: {
    marginTop: SPACING.md,
    height: 56,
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
