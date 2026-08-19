import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { Users } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useAuthGate } from '@/hooks/useAuthGate';
import { useMyPacks } from '@/hooks/useMyPacks';
import { useAuthStore } from '@/store/authStore';
import { useChallengeHubStore } from '@/store/challengeHubStore';

export default function HubIndexScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const { isGuest } = useAuthStore();
  const { ensureAuthenticated } = useAuthGate();
  const { currentPack, currentPackId, isLoading, isError, error, refetch } = useMyPacks();
  const lastHubTab = useChallengeHubStore((state) =>
    currentPackId ? (state.lastHubTabByPack[currentPackId] ?? 'chat') : 'chat',
  );

  useEffect(() => {
    if (!currentPackId || isGuest || pathname !== '/hub') return;
    router.push(`/(tabs)/hub/${currentPackId}/${lastHubTab}` as never);
  }, [currentPackId, isGuest, lastHubTab, pathname, router]);

  if (isGuest) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Group Hub</Text>
        <Text style={styles.body}>
          Sign in to open live chat, proof feed, and the pack protocol.
        </Text>
        <HapticPressable
          accessibilityLabel="Sign in to unlock Hub"
          style={styles.primaryBtn}
          onPress={() => ensureAuthenticated('/(tabs)/hub')}
        >
          <Text style={styles.primaryBtnText}>Sign in to unlock Hub</Text>
        </HapticPressable>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.brand.gold} />
        <Text style={styles.body}>Loading your current pack…</Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Hub unavailable</Text>
        <Text style={styles.body}>
          {error instanceof Error ? error.message : 'Could not load the hub yet.'}
        </Text>
        <HapticPressable
          accessibilityLabel="Retry loading hub"
          style={styles.primaryBtn}
          onPress={() => {
            void refetch();
          }}
        >
          <Text style={styles.primaryBtnText}>Retry</Text>
        </HapticPressable>
      </View>
    );
  }

  if (!currentPack) {
    return (
      <View style={styles.center}>
        <View style={styles.emptyIcon}>
          <Users color={COLORS.brand.gold} size={26} strokeWidth={1.8} />
        </View>
        <Text style={styles.title}>No pack selected</Text>
        <Text style={styles.body}>
          Create a new pack or join with an invite code before opening the hub.
        </Text>
        <View style={styles.actionRow}>
          <HapticPressable
            accessibilityLabel="Join a pack"
            style={styles.secondaryBtn}
            onPress={() => router.push('/(tabs)/challenges/join')}
          >
            <Text style={styles.secondaryBtnText}>Join Pack</Text>
          </HapticPressable>
          <HapticPressable
            accessibilityLabel="Create a pack"
            style={styles.primaryBtn}
            onPress={() => router.push('/(tabs)/challenges/create/step1')}
          >
            <Text style={styles.primaryBtnText}>Create Pack</Text>
          </HapticPressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.center}>
      <ActivityIndicator color={COLORS.brand.gold} />
      <Text style={styles.body}>Opening {currentPack.name}…</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    gap: SPACING.md,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
  },
  title: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  body: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 320,
  },
  actionRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  primaryBtn: {
    minHeight: 50,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  secondaryBtn: {
    minHeight: 50,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.bg.elevated,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
});
