import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { COLORS, TYPOGRAPHY } from '@/constants/tokens';

export default function JoinInviteRedirectScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string | string[] }>();

  useEffect(() => {
    const rawCode =
      typeof params.code === 'string'
        ? params.code
        : Array.isArray(params.code) && params.code[0]
          ? params.code[0]
          : '';

    const normalizedCode = rawCode
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 8);

    if (!normalizedCode) {
      router.replace('/(tabs)/challenges/join');
      return;
    }

    router.replace({
      pathname: '/(tabs)/challenges/join',
      params: { code: normalizedCode },
    });
  }, [params.code, router]);

  return (
    <View style={styles.root}>
      <ActivityIndicator color={COLORS.brand.gold} />
      <Text style={styles.text}>Opening invite…</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: COLORS.bg.primary,
  },
  text: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
  },
});
