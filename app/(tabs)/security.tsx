import { useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useAuthStore } from '@/store/authStore';

export default function SecurityScreen() {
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
    <View style={styles.container}>
      <Text style={styles.title}>Security Settings</Text>
      <Text style={styles.sub}>
        {isGuest ? 'Guest session' : (user?.email ?? 'Signed in')} · Keep secure defaults enabled.
      </Text>

      <View style={styles.row}>
        <View style={styles.copy}>
          <Text style={styles.rowTitle}>Secure email change</Text>
          <Text style={styles.rowBody}>Require confirmation on old and new addresses.</Text>
        </View>
        <Switch
          value={secureEmailChange}
          onValueChange={setSecureEmailChange}
          thumbColor={secureEmailChange ? COLORS.brand.gold : COLORS.text.muted}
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
          thumbColor={securePasswordChange ? COLORS.brand.gold : COLORS.text.muted}
        />
      </View>

      <HapticPressable style={styles.primaryBtn} onPress={handleChangePassword}>
        <Text style={styles.primaryText}>Change password</Text>
      </HapticPressable>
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
  title: { color: COLORS.text.primary, fontSize: TYPOGRAPHY.sizes.h2, fontWeight: '900' },
  sub: { color: COLORS.text.secondary, fontSize: TYPOGRAPHY.sizes.small },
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
  copy: { flex: 1, gap: SPACING.xs },
  rowTitle: { color: COLORS.text.primary, fontSize: TYPOGRAPHY.sizes.body, fontWeight: '800' },
  rowBody: { color: COLORS.text.muted, fontSize: TYPOGRAPHY.sizes.micro, lineHeight: 18 },
  primaryBtn: {
    height: 54,
    borderRadius: RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.brand.gold,
  },
  primaryText: { color: COLORS.text.inverse, fontSize: TYPOGRAPHY.sizes.body, fontWeight: '900' },
});
