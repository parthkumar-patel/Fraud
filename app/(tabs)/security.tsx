import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ShieldCheck } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useAuthStore } from '@/store/authStore';

export default function SecurityScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isGuest, user } = useAuthStore();
  const [secureEmailChange, setSecureEmailChange] = useState(true);
  const [securePasswordChange, setSecurePasswordChange] = useState(true);

  function handleChangePassword() {
    if (isGuest) {
      Alert.alert('Sign in required', 'Sign in to update password.');
      return;
    }
    Alert.alert(
      'Password changes',
      'Use Forgot Password from Email Sign-In for reset flows until dedicated in-app mutation is added.',
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + SPACING.md }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <HapticPressable
          accessibilityLabel="Go back"
          feedbackType="light"
          style={styles.backBtn}
          onPress={() => router.back()}
        >
          <ArrowLeft color={COLORS.text.primary} size={20} strokeWidth={2} />
        </HapticPressable>
        <Text style={styles.headerTitle}>Security</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.hero}>
        <View style={styles.heroBadge}>
          <ShieldCheck color={COLORS.brand.gold} size={18} strokeWidth={2} />
          <Text style={styles.heroBadgeText}>Secure defaults</Text>
        </View>
        <Text style={styles.title}>Security Settings</Text>
        <Text style={styles.sub}>
          {isGuest ? 'Guest session' : (user?.email ?? 'Signed in')} · Keep secure defaults enabled.
        </Text>
      </View>

      <View style={styles.row}>
        <View style={styles.copy}>
          <Text style={styles.rowTitle}>Secure email change</Text>
          <Text style={styles.rowBody}>Require confirmation on old and new addresses.</Text>
        </View>
        <Switch
          value={secureEmailChange}
          onValueChange={setSecureEmailChange}
          trackColor={{ false: COLORS.border.default, true: COLORS.brand.green }}
          thumbColor={COLORS.ui.white}
        />
      </View>

      <View style={styles.row}>
        <View style={styles.copy}>
          <Text style={styles.rowTitle}>Secure password change</Text>
          <Text style={styles.rowBody}>Require recent auth before password updates.</Text>
        </View>
        <Switch
          value={securePasswordChange}
          onValueChange={setSecurePasswordChange}
          trackColor={{ false: COLORS.border.default, true: COLORS.brand.green }}
          thumbColor={COLORS.ui.white}
        />
      </View>

      <HapticPressable style={styles.primaryBtn} onPress={handleChangePassword}>
        <Text style={styles.primaryText}>Change password</Text>
      </HapticPressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
  },
  content: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
    gap: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  headerTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  headerSpacer: {
    width: 40,
  },
  hero: {
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayGold20,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
  },
  heroBadgeText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.5,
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
    lineHeight: 24,
  },
  row: {
    borderWidth: 1,
    borderColor: COLORS.border.default,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.md,
    flexDirection: 'row',
    gap: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  copy: {
    flex: 1,
    gap: SPACING.xs,
  },
  rowTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '800',
  },
  rowBody: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 22,
  },
  primaryBtn: {
    marginTop: SPACING.sm,
    height: 56,
    borderRadius: RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.brand.gold,
  },
  primaryText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
  },
});
