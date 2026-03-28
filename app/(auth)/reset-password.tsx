import { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { supabase } from '@/lib/supabase';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleUpdatePassword() {
    if (!password) {
      Alert.alert('Password required', 'Enter a new password.');
      return;
    }

    setIsSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setIsSaving(false);

    if (error) {
      Alert.alert('Unable to update password', error.message);
      return;
    }
    Alert.alert('Password updated', 'You can now sign in with your new password.');
    router.replace('/(auth)/email-sign-in');
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Set new password</Text>
      <Text style={styles.sub}>Create a strong password to secure your account.</Text>

      <TextInput
        style={styles.input}
        placeholder="New password"
        placeholderTextColor={COLORS.text.muted}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <HapticPressable style={styles.btn} onPress={handleUpdatePassword} disabled={isSaving}>
        <Text style={styles.btnText}>{isSaving ? 'UPDATING...' : 'UPDATE PASSWORD'}</Text>
      </HapticPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    gap: SPACING.md,
  },
  title: { color: COLORS.text.primary, fontSize: TYPOGRAPHY.sizes.h2, fontWeight: '900' },
  sub: { color: COLORS.text.secondary, fontSize: TYPOGRAPHY.sizes.small },
  input: {
    height: 52,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    color: COLORS.text.primary,
    paddingHorizontal: SPACING.md,
    fontSize: TYPOGRAPHY.sizes.body,
  },
  btn: {
    height: 54,
    borderRadius: RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.brand.gold,
  },
  btnText: { color: COLORS.text.inverse, fontSize: TYPOGRAPHY.sizes.body, fontWeight: '900' },
});
