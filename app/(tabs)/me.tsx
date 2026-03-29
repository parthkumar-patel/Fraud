import { Alert, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, MailCheck, ShieldCheck, Sparkles, LogOut } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '@/constants/tokens';
import { useAuthStore } from '@/store/authStore';
import { useProofStore } from '@/store/proofStore';

function statValue(logCount: number, photoCount: number, verified: boolean) {
  return [
    { label: 'Sessions', value: String(logCount) },
    { label: 'Proofs', value: String(photoCount) },
    { label: 'Trust', value: verified ? 'Verified' : 'Pending', compact: true },
  ];
}

export default function MeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, isGuest, signOut } = useAuthStore();
  const workoutLogs = useProofStore((state) => state.workoutLogs);
  const isVerified = !!user?.email_confirmed_at;
  const avatarUrl = user?.user_metadata?.['avatar_url'];
  const displayName =
    user?.user_metadata?.['display_name'] ?? user?.user_metadata?.['username'] ?? 'Fraud Runner';
  const email = isGuest ? 'Guest preview active' : (user?.email ?? 'Signed-in account');
  const photoCount = workoutLogs.reduce((sum, log) => sum + log.photos.length, 0);
  const stats = statValue(workoutLogs.length, photoCount, isVerified);

  async function handleSignOut() {
    try {
      await signOut();
      router.replace('/(auth)');
    } catch (error) {
      Alert.alert('Sign out failed', error instanceof Error ? error.message : 'Please try again.');
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + SPACING.md }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.hero}>
        <View style={styles.avatarShell}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.avatarInitial}>{displayName.charAt(0).toUpperCase()}</Text>
            </View>
          )}
        </View>

        <View style={styles.heroCopy}>
          <Text style={styles.kicker}>Profile</Text>
          <Text style={styles.title}>{displayName}</Text>
          <Text style={styles.sub}>{email}</Text>
          <View
            style={[
              styles.statusPill,
              isVerified ? styles.statusPillVerified : styles.statusPillPending,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                isVerified ? styles.statusTextVerified : styles.statusTextPending,
              ]}
            >
              {isGuest
                ? 'Guest Mode'
                : isVerified
                  ? 'Trust badge unlocked'
                  : 'Verification pending'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.statsRow}>
        {stats.map((stat) => (
          <View key={stat.label} style={styles.statCard}>
            <Text
              style={[styles.statValue, stat.compact && styles.statValueCompact]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {stat.value}
            </Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account essentials</Text>

        <HapticPressable
          style={styles.linkCard}
          onPress={() => router.push('/(tabs)/verify-email')}
        >
          <View style={styles.linkIcon}>
            <MailCheck color={COLORS.brand.gold} size={18} strokeWidth={2} />
          </View>
          <View style={styles.linkCopy}>
            <Text style={styles.linkTitle}>
              {isVerified ? 'Manage verification' : 'Verify your email'}
            </Text>
            <Text style={styles.linkBody}>
              {isVerified
                ? 'Keep your trust badge and bonus reward status in sync.'
                : 'Unlock bonus XP and make your proof look more legit.'}
            </Text>
          </View>
          <ChevronRight color={COLORS.text.muted} size={18} strokeWidth={2} />
        </HapticPressable>

        <HapticPressable style={styles.linkCard} onPress={() => router.push('/(tabs)/security')}>
          <View style={styles.linkIcon}>
            <ShieldCheck color={COLORS.brand.gold} size={18} strokeWidth={2} />
          </View>
          <View style={styles.linkCopy}>
            <Text style={styles.linkTitle}>Security</Text>
            <Text style={styles.linkBody}>
              Review change-protection defaults and password reset guidance.
            </Text>
          </View>
          <ChevronRight color={COLORS.text.muted} size={18} strokeWidth={2} />
        </HapticPressable>

        <HapticPressable style={styles.linkCard} onPress={() => router.push('/(tabs)/challenges')}>
          <View style={styles.linkIcon}>
            <Sparkles color={COLORS.brand.gold} size={18} strokeWidth={2} />
          </View>
          <View style={styles.linkCopy}>
            <Text style={styles.linkTitle}>Challenge setup</Text>
            <Text style={styles.linkBody}>
              Jump back into packs, rankings, and accountability surfaces.
            </Text>
          </View>
          <ChevronRight color={COLORS.text.muted} size={18} strokeWidth={2} />
        </HapticPressable>
      </View>

      {isGuest ? (
        <HapticPressable
          style={styles.primaryBtn}
          onPress={() => router.push('/(auth)/auth-choice')}
        >
          <Text style={styles.primaryText}>Create or sign in account</Text>
        </HapticPressable>
      ) : (
        <HapticPressable style={styles.signOutBtn} onPress={handleSignOut}>
          <LogOut color={COLORS.text.inverse} size={18} strokeWidth={2} />
          <Text style={styles.signOutText}>Sign out</Text>
        </HapticPressable>
      )}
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
    gap: SPACING.lg,
  },
  hero: {
    gap: SPACING.md,
  },
  avatarShell: {
    width: 84,
    height: 84,
    borderRadius: 42,
    padding: 3,
    backgroundColor: COLORS.brand.gold,
    shadowColor: COLORS.brand.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 39,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg.elevated,
  },
  avatarInitial: {
    color: COLORS.text.primary,
    fontSize: 28,
    fontWeight: '900',
  },
  heroCopy: {
    gap: SPACING.xs,
  },
  kicker: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  title: {
    color: COLORS.text.primary,
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: -1.4,
  },
  sub: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.body,
  },
  statusPill: {
    marginTop: SPACING.xs,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  statusPillVerified: {
    backgroundColor: COLORS.ui.overlayGreen10,
    borderColor: COLORS.border.verified,
  },
  statusPillPending: {
    backgroundColor: COLORS.ui.overlayGold20,
    borderColor: COLORS.border.highlight,
  },
  statusText: {
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
  },
  statusTextVerified: {
    color: COLORS.brand.green,
  },
  statusTextPending: {
    color: COLORS.brand.gold,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  statCard: {
    flex: 1,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.md,
    gap: 6,
  },
  statValue: {
    color: COLORS.text.primary,
    fontSize: 20,
    fontWeight: '900',
  },
  statValueCompact: {
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: -0.3,
  },
  statLabel: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  section: {
    gap: SPACING.sm,
  },
  sectionTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.md,
  },
  linkIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg.elevated,
  },
  linkCopy: {
    flex: 1,
    gap: 4,
  },
  linkTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '800',
  },
  linkBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  primaryBtn: {
    height: 54,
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
  signOutBtn: {
    height: 54,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  signOutText: {
    color: COLORS.text.inverse,
    fontWeight: '900',
    fontSize: TYPOGRAPHY.sizes.body,
  },
});
