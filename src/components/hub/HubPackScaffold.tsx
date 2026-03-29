import { Alert, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMemo, type PropsWithChildren, type ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronRight,
  LayoutPanelTop,
  Menu,
  Pin,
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

type HubTabBadge = {
  count?: number;
  dot?: boolean;
};

function buildPinnedRuleSummary(
  pack: ReturnType<typeof useHubPackContext>['pack'],
  isAdmin: boolean,
) {
  if (!pack) {
    return 'Current rule: waiting for pack details to sync.';
  }

  const targetSessions = Math.max(pack.sessions_per_week ?? 0, 1);
  const cadence = `${targetSessions} verified ${
    targetSessions === 1 ? 'session' : 'sessions'
  } each week`;
  const minimum = `${pack.min_session_minutes} min minimum`;
  const location = pack.geofence_name?.trim()
    ? `inside ${pack.geofence_name.trim()}`
    : 'inside the assigned zone';
  const strict = pack.strict_mode ? 'Strict mode is live.' : 'Standard protocol is live.';
  const ownership = isAdmin
    ? 'You can tune enforcement in Rules next.'
    : 'Rules edits stay admin only.';

  return `Current rule: ${cadence}. Every check-in must be ${minimum} ${location}. ${strict} ${ownership}`;
}

function formatTabBadgeValue(count: number) {
  return count > 99 ? '99+' : String(count);
}

export function HubPackScaffold({
  activeTab,
  title,
  subtitle,
  children,
  pinnedRuleLabel,
  tabBadges,
  hideSectionHead,
  footer,
  footerInset = 0,
}: PropsWithChildren<{
  activeTab: HubTabSlug;
  title: string;
  subtitle: string;
  pinnedRuleLabel?: string;
  tabBadges?: Partial<Record<HubTabSlug, HubTabBadge>>;
  hideSectionHead?: boolean;
  footer?: ReactNode;
  footerInset?: number;
}>) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { user } = useAuthStore();
  const avatarUrl = user?.user_metadata?.['avatar_url'];
  const userInitial = (user?.email ?? 'U').charAt(0).toUpperCase();

  const { pack, packId, isAdmin, setLastHubTab } = useHubPackContext();

  const resolvedPinnedRule = useMemo(
    () => pinnedRuleLabel ?? buildPinnedRuleSummary(pack, isAdmin),
    [isAdmin, pack, pinnedRuleLabel],
  );

  const resolvedTabBadges = useMemo<Partial<Record<HubTabSlug, HubTabBadge>>>(() => {
    const baseBadges: Partial<Record<HubTabSlug, HubTabBadge>> = {};

    if ((pack?.unreadCount ?? 0) > 0) {
      baseBadges.chat = { count: pack?.unreadCount ?? 0 };
    }

    return { ...baseBadges, ...tabBadges };
  }, [pack?.unreadCount, tabBadges]);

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
        contentContainerStyle={{
          paddingBottom: tabBarHeight + insets.bottom + 28 + footerInset,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.packHeader}>
          <View style={styles.packHeaderCard}>
            <View style={styles.packHeaderTop}>
              <View style={styles.packIconWrap}>
                <Users color={COLORS.brand.gold} size={28} strokeWidth={1.8} />
              </View>
              <View style={styles.packCopy}>
                <Text style={styles.packEyebrow}>{pack?.categoryLabel ?? 'Active pack'}</Text>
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

            <View style={styles.packSignalRow}>
              <View style={styles.packSignalChip}>
                <Users color={COLORS.text.secondary} size={12} strokeWidth={2} />
                <Text style={styles.packSignalText}>{pack?.memberHint ?? 'Pack syncing'}</Text>
              </View>
              <View
                style={[
                  styles.packSignalChip,
                  pack?.strict_mode ? styles.packSignalChipGold : styles.packSignalChipMuted,
                ]}
              >
                <ShieldAlert
                  color={pack?.strict_mode ? COLORS.brand.gold : COLORS.text.muted}
                  size={12}
                  strokeWidth={2}
                />
                <Text
                  style={[
                    styles.packSignalText,
                    pack?.strict_mode ? styles.packSignalTextGold : styles.packSignalTextMuted,
                  ]}
                >
                  {pack?.strict_mode ? 'Strict mode' : 'Standard mode'}
                </Text>
              </View>
              {isAdmin ? (
                <View style={styles.adminChipMuted}>
                  <Text style={styles.adminChipMutedText}>Protocol owner</Text>
                </View>
              ) : null}
            </View>

            <Text style={styles.packSummary}>
              {pack?.cadenceSummary ?? 'No cadence summary yet'}
            </Text>
          </View>
        </View>

        <View style={styles.segmentedWrap}>
          {HUB_TABS.map((tab) => {
            const selected = tab.key === activeTab;
            const badge = resolvedTabBadges[tab.key];
            return (
              <HapticPressable
                key={tab.key}
                style={[styles.segmentedBtn, selected && styles.segmentedBtnSelected]}
                onPress={() => openTab(tab.key)}
              >
                <View style={styles.segmentedInner}>
                  <Text style={[styles.segmentedText, selected && styles.segmentedTextSelected]}>
                    {tab.label}
                  </Text>
                  {badge?.dot || (badge?.count ?? 0) > 0 ? (
                    <View style={styles.segmentedBadge}>
                      {badge?.dot && !(badge?.count ?? 0) ? (
                        <View style={styles.segmentedBadgeDot} />
                      ) : null}
                      {(badge?.count ?? 0) > 0 ? (
                        <Text style={styles.segmentedBadgeText}>
                          {formatTabBadgeValue(badge?.count ?? 0)}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              </HapticPressable>
            );
          })}
        </View>

        <View style={styles.pinnedRuleCard}>
          <View style={styles.pinnedRuleAccent} />
          <View style={styles.pinnedRuleContent}>
            <View style={styles.pinnedRuleLabelRow}>
              <Pin color={COLORS.brand.gold} size={12} strokeWidth={2.2} />
              <Text style={styles.pinnedRuleLabel}>Current Rule</Text>
            </View>
            <Text style={styles.pinnedRuleText}>{resolvedPinnedRule}</Text>
            {isAdmin ? (
              <HapticPressable style={styles.adminActionBtn} onPress={() => openTab('rules')}>
                <Settings2 color={COLORS.brand.gold} size={14} strokeWidth={1.8} />
                <Text style={styles.adminActionText}>Rule controls next</Text>
              </HapticPressable>
            ) : null}
          </View>
        </View>

        {!hideSectionHead ? (
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>{title}</Text>
            <Text style={styles.sectionSub}>{subtitle}</Text>
          </View>
        ) : null}

        <View style={[styles.contentWrap, hideSectionHead && styles.contentWrapCompact]}>
          {children}
        </View>
      </ScrollView>

      {footer ? (
        <View
          pointerEvents="box-none"
          style={[
            styles.footerWrap,
            {
              left: SPACING.lg,
              right: SPACING.lg,
              bottom: tabBarHeight + insets.bottom + SPACING.sm,
            },
          ]}
        >
          {footer}
        </View>
      ) : null}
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
    backgroundColor: COLORS.bg.secondary,
  },
  packHeaderCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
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
  packEyebrow: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  packName: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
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
  packSignalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  packSignalChip: {
    minHeight: 28,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.primary,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  packSignalChipGold: {
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayBlue30,
  },
  packSignalChipMuted: {
    backgroundColor: COLORS.bg.primary,
  },
  packSignalText: {
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  packSignalTextGold: {
    color: COLORS.brand.gold,
  },
  packSignalTextMuted: {
    color: COLORS.text.muted,
  },
  packSummary: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  adminChipMuted: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: COLORS.bg.primary,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
  },
  adminChipMutedText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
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
  segmentedInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  segmentedBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: RADIUS.full,
    paddingHorizontal: 5,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentedBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.text.inverse,
  },
  segmentedBadgeText: {
    color: COLORS.text.inverse,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  pinnedRuleCard: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  pinnedRuleAccent: {
    width: 4,
    backgroundColor: COLORS.brand.gold,
  },
  pinnedRuleContent: {
    flex: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    gap: 8,
  },
  pinnedRuleLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pinnedRuleLabel: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  pinnedRuleText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  adminActionBtn: {
    alignSelf: 'flex-start',
    marginTop: 2,
    minHeight: 32,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.bg.primary,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  adminActionText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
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
  contentWrapCompact: {
    paddingTop: SPACING.md,
  },
  footerWrap: {
    position: 'absolute',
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
