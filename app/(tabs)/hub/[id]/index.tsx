import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, usePathname, useRouter } from 'expo-router';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS } from '@/constants/tokens';
import { useChallengeHubStore } from '@/store/challengeHubStore';
import { normalizeHubTab } from '@/lib/hubTabs';
import { RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';

export default function HubPackIndexRedirect() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const packId =
    typeof params.id === 'string' ? params.id : Array.isArray(params.id) ? params.id[0] : '';
  const lastTab = normalizeHubTab(
    useChallengeHubStore((state) => (packId ? state.lastHubTabByPack[packId] : 'chat')),
  );

  useEffect(() => {
    if (!packId || pathname !== `/hub/${packId}`) return;
    router.push(`/(tabs)/hub/${packId}/${lastTab}` as never);
  }, [lastTab, packId, pathname, router]);

  if (!packId) {
    return (
      <View style={styles.root}>
        <Text style={styles.title}>Pack link is incomplete</Text>
        <Text style={styles.body}>
          This Hub link is missing the pack ID. Open Challenges or Hub to pick a real pack before
          continuing.
        </Text>
        <HapticPressable style={styles.cta} onPress={() => router.replace('/(tabs)/hub')}>
          <Text style={styles.ctaText}>Back to Hub</Text>
        </HapticPressable>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <ActivityIndicator color={COLORS.brand.gold} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    gap: SPACING.md,
  },
  title: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  body: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 320,
  },
  cta: {
    minHeight: 48,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.bg.elevated,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
});
