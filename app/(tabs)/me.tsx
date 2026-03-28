import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '@/constants/tokens';
import { useAuthStore } from '@/store/authStore';

export default function MeScreen() {
  const router = useRouter();
  const { user, isGuest, signOut } = useAuthStore();
  const isVerified = !!user?.email_confirmed_at;

  async function handleSignOut() {
    try {
      await signOut();
      router.replace('/(auth)');
    } catch (error) {
      Alert.alert('Sign out failed', error instanceof Error ? error.message : 'Please try again.');
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.text}>My Profile</Text>
      <Text style={styles.sub}>
        {isGuest ? 'Guest mode active' : (user?.email ?? 'Signed-in account')}
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Email verification</Text>
        <Text style={styles.cardBody}>
          {isGuest
            ? 'Sign in to enable verification rewards.'
            : isVerified
              ? 'Verified. Bonus reward already unlocked.'
              : 'Unverified. Verify to unlock bonus XP and trust badge.'}
        </Text>
        <HapticPressable style={styles.cardBtn} onPress={() => router.push('/(tabs)/verify-email')}>
          <Text style={styles.cardBtnText}>
            {isVerified ? 'Manage verification' : 'Verify now'}
          </Text>
        </HapticPressable>
      </View>

      <HapticPressable style={styles.secondaryBtn} onPress={() => router.push('/(tabs)/security')}>
        <Text style={styles.secondaryText}>Security settings</Text>
      </HapticPressable>

      {isGuest ? (
        <HapticPressable
          style={styles.primaryBtn}
          onPress={() => router.push('/(auth)/auth-choice')}
        >
          <Text style={styles.primaryText}>Create or sign in account</Text>
        </HapticPressable>
      ) : (
        <HapticPressable style={styles.primaryBtn} onPress={handleSignOut}>
          <Text style={styles.primaryText}>Sign out</Text>
        </HapticPressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
    gap: SPACING.md,
  },
  text: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
  },
  sub: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.small,
  },
  card: {
    borderWidth: 1,
    borderColor: COLORS.border.default,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  cardTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '800',
  },
  cardBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  cardBtn: {
    marginTop: SPACING.xs,
    height: 44,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBtnText: {
    color: COLORS.brand.gold,
    fontWeight: '800',
    fontSize: TYPOGRAPHY.sizes.small,
  },
  secondaryBtn: {
    height: 50,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    color: COLORS.text.primary,
    fontWeight: '700',
    fontSize: TYPOGRAPHY.sizes.small,
  },
  primaryBtn: {
    height: 52,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    color: COLORS.text.inverse,
    fontWeight: '900',
    fontSize: TYPOGRAPHY.sizes.body,
  },
});
