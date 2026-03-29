import { Alert, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { PropsWithChildren } from 'react';
import { useRouter } from 'expo-router';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronRight,
  LayoutPanelTop,
  Menu,
  Settings2,
  ShieldAlert,
  Trophy,
  Users,
} from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useHubPackContext } from '@/components/hub/HubPackContext';
import { useAuthStore } from '@/store/authStore';
import type { HubTabSlug } from '@/store/challengeHubStore';

const HUB_TABS: { key: HubTabSlug; label: string }[] = [
  { key: 'chat', label: 'Chat' },
  { key: 'stats', label: 'Stats' },
  { key: 'vault', label: 'Vault' },
  { key: 'rules', label: 'Rules' },
  { key: 'feed', label: 'Feed' },
];

export function HubPackScaffold({
  activeTab,
  title,
  subtitle,
  children,
}: PropsWithChildren<{
  activeTab: HubTabSlug;
  title: string;
  subtitle: string;
}>) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { user } = useAuthStore();
  const avatarUrl = user?.user_metadata?.['avatar_url'];
  const userInitial = (user?.email ?? 'U').charAt(0).toUpperCase();

  const { pack, packId, isAdmin, setLastHubTab } = useHubPackContext();

  function openQuickMenu() {
    Alert.alert('Hub quick actions', 'Jump between the main pack surfaces.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Challenges', onPress: () => router.push('/(tabs)/challenges') },
      { text: 'Home', onPress: () => router.push('/(tabs)') },
      { text: 'Profile', onPress: () => router.push('/(tabs)/me') },
    ]);
  }

  function openSettings() {
    router.push({
      pathname: '/(tabs)/hub/[id]/[tab]',
      params: { id: packId, tab: 'rules' },
    } as never);
  }

  function openTab(tab: HubTabSlug) {
    setLastHubTab(tab);
    router.replace({
      pathname: '/(tabs)/hub/[id]/[tab]',
      params: { id: packId, tab },
    } as never);
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.appBar}>
        <View style={styles.appBarLeft}>
          <HapticPressable style={styles.iconBtn} onPress={openQuickMenu}>
            <Menu color={COLORS.brand.gold} size={22} strokeWidth={1.8} />
          </HapticPressable>
          <Text style={styles.wordmark}>FRAUD</Text>
        </View>
        <View style={styles.appBarRight}>
          {pack ? (
            <HapticPressable style={styles.memberPill} onPress={() => openTab('stats')}>
              <Users color={COLORS.text.secondary} size={15} strokeWidth={1.8} />
              <Text style={styles.memberPillText}>{pack.memberCount}</Text>
            </HapticPressable>
          ) : null}
          <View style={styles.avatarContainer}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Text style={styles.avatarInitial}>{userInitial}</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: tabBarHeight + insets.bottom + 28 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.packHeader}>
          <View style={styles.packHeaderTop}>
            <View style={styles.packIconWrap}>
              <Users color={COLORS.brand.gold} size={28} strokeWidth={1.8} />
            </View>
            <View style={styles.packCopy}>
              <Text style={styles.packName}>{pack?.name ?? 'Unknown Pack'}</Text>
              <View style={styles.packMetaRow}>
                <View style={styles.liveDot} />
                <Text style={styles.packMetaText}>
                  {pack?.activeNowCount ?? 0} active now · {pack?.memberCount ?? 0} members
                </Text>
              </View>
            </View>
            <HapticPressable style={styles.settingsBtn} onPress={openSettings}>
              <Settings2 color={COLORS.text.muted} size={18} strokeWidth={1.8} />
            </HapticPressable>
          </View>
          <View style={styles.packSummaryRow}>
            <Text style={styles.packSummary}>
              {pack?.cadenceSummary ?? 'No cadence summary yet'}
            </Text>
            {isAdmin ? (
              <View style={styles.adminChip}>
                <ShieldAlert color={COLORS.text.inverse} size={12} strokeWidth={2} />
                <Text style={styles.adminChipText}>Admin</Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.segmentedWrap}>
          {HUB_TABS.map((tab) => {
            const selected = tab.key === activeTab;
            return (
              <HapticPressable
                key={tab.key}
                style={[styles.segmentedBtn, selected && styles.segmentedBtnSelected]}
                onPress={() => openTab(tab.key)}
              >
                <Text style={[styles.segmentedText, selected && styles.segmentedTextSelected]}>
                  {tab.label}
                </Text>
              </HapticPressable>
            );
          })}
        </View>

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>{title}</Text>
          <Text style={styles.sectionSub}>{subtitle}</Text>
        </View>

        <View style={styles.contentWrap}>{children}</View>
      </ScrollView>
    </View>
  );
}

export function HubPlaceholderCard({
  icon = 'panel',
  title,
  body,
  cta,
}: {
  icon?: 'panel' | 'trophy' | 'shield';
  title: string;
  body: string;
  cta: string;
}) {
  const Icon = icon === 'trophy' ? Trophy : icon === 'shield' ? ShieldAlert : LayoutPanelTop;

  return (
    <View style={styles.placeholderCard}>
      <View style={styles.placeholderIcon}>
        <Icon color={COLORS.brand.gold} size={22} strokeWidth={1.8} />
      </View>
      <Text style={styles.placeholderTitle}>{title}</Text>
      <Text style={styles.placeholderBody}>{body}</Text>
      <View style={styles.placeholderCtaRow}>
        <Text style={styles.placeholderCta}>{cta}</Text>
        <ChevronRight color={COLORS.brand.gold} size={16} strokeWidth={2} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
  },
  appBar: {
    height: 64,
    paddingHorizontal: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.bg.secondary,
    backgroundColor: COLORS.bg.primary,
  },
  appBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  appBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    color: COLORS.brand.gold,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -1,
    textShadowColor: COLORS.brand.goldGlow,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  memberPill: {
    minWidth: 84,
    height: 42,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.bg.elevated,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  memberPillText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.brand.gold,
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    backgroundColor: COLORS.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  scroll: {
    flex: 1,
  },
  packHeader: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.bg.secondary,
    gap: SPACING.md,
  },
  packHeaderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  packIconWrap: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.ui.overlayBlue30,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packCopy: {
    flex: 1,
    gap: 4,
  },
  packName: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: -0.6,
  },
  packMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.brand.green,
  },
  packMetaText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  settingsBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.bg.primary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  packSummary: {
    flex: 1,
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  adminChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: COLORS.brand.gold,
  },
  adminChipText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  segmentedWrap: {
    flexDirection: 'row',
    gap: 6,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    padding: 6,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  segmentedBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  segmentedBtnSelected: {
    backgroundColor: COLORS.ui.overlayBlue30,
  },
  segmentedText: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  segmentedTextSelected: {
    color: COLORS.brand.gold,
  },
  sectionHead: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
    gap: 4,
  },
  sectionTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h1,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: -0.6,
  },
  sectionSub: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  contentWrap: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    gap: SPACING.md,
  },
  placeholderCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  placeholderIcon: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: -0.3,
  },
  placeholderBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  placeholderCtaRow: {
    marginTop: SPACING.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  placeholderCta: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
});
