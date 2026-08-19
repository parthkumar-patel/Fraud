import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useEffect, useMemo, type PropsWithChildren, type ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Clock3,
  ChevronRight,
  Hash,
  LayoutPanelTop,
  MapPin,
  Menu,
  Settings2,
  Share2,
  ShieldAlert,
  Trophy,
  Users,
} from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useHubPackContext } from '@/components/hub/HubPackContext';
import { useAuthStore } from '@/store/authStore';
import { buildChallengeInviteDeepLink, buildChallengeInviteLink } from '@/lib/challengeCreation';
import { HUB_TABS, type HubTabBadge, type HubTabSlug } from '@/lib/hubTabs';

function formatTabBadgeValue(count: number) {
  return count > 99 ? '99+' : String(count);
}

export function HubPackScaffold({
  activeTab,
  title,
  subtitle,
  children,
  tabBadges,
  hideSectionHead,
  footer,
  footerInset = 0,
}: PropsWithChildren<{
  activeTab: HubTabSlug;
  title: string;
  subtitle: string;
  tabBadges?: Partial<Record<HubTabSlug, HubTabBadge>>;
  hideSectionHead?: boolean;
  footer?: ReactNode;
  footerInset?: number;
}>) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const avatarUrl = user?.user_metadata?.['avatar_url'];
  const userInitial = (user?.email ?? 'U').charAt(0).toUpperCase();

  const {
    pack,
    packId,
    isAdmin,
    lastHubTab,
    setLastHubTab,
    tabBadges: contextTabBadges,
    vaultAssetCount,
  } = useHubPackContext();

  const resolvedTabBadges = useMemo<Partial<Record<HubTabSlug, HubTabBadge>>>(() => {
    return { ...contextTabBadges, ...tabBadges };
  }, [contextTabBadges, tabBadges]);

  const inviteCode = pack?.invite_code?.trim().toUpperCase() ?? null;
  const inviteLink =
    pack?.invite_link?.trim() || (inviteCode ? buildChallengeInviteLink(inviteCode) : null);
  const appInviteLink = inviteCode ? buildChallengeInviteDeepLink(inviteCode) : null;
  const targetSessions = Math.max(pack?.sessions_per_week ?? 0, 1);
  const locationLabel = pack?.geofence_name?.trim() || 'Custom zone';
  const progressLabel = pack
    ? `${pack.sessionsCompleted}/${targetSessions} sessions`
    : 'Progress syncing';
  const minutesLabel = pack ? `${pack.min_session_minutes} min floor` : 'Minutes syncing';
  const membersLabel = pack
    ? `${pack.memberCount} ${pack.memberCount === 1 ? 'member' : 'members'}`
    : 'Members syncing';
  const strictLabel = pack ? (pack.strict_mode ? 'Strict mode' : 'Standard mode') : 'Mode syncing';

  function openQuickMenu() {
    Alert.alert('Hub quick actions', 'Jump between the main pack surfaces.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Challenges', onPress: () => router.push('/(tabs)/challenges') },
      { text: 'Home', onPress: () => router.push('/(tabs)') },
      { text: 'Profile', onPress: () => router.push('/(tabs)/me') },
    ]);
  }

  function openSettings() {
    router.push(`/(tabs)/hub/${packId}/rules` as never);
  }

  function openInviteDetails() {
    if (!inviteCode) {
      Alert.alert(
        'Invite syncing',
        'This pack is still syncing its join code. Give it a second and try again.',
      );
      return;
    }

    const linkLine = inviteLink ? `\n\nInvite link:\n${inviteLink}` : '';
    Alert.alert(
      `${pack?.name ?? 'Pack'} invite`,
      `Tell your friend to open Join Pack and enter code ${inviteCode}.${linkLine}`,
      [
        { text: 'Close', style: 'cancel' },
        { text: 'Share', onPress: () => void sharePackInvite() },
      ],
    );
  }

  async function sharePackInvite() {
    if (!inviteCode) {
      Alert.alert(
        'Invite syncing',
        'This pack is still syncing its share link. Try again in a moment.',
      );
      return;
    }

    const shareMessage = [
      `Join my FRAUD pack: ${pack?.name ?? 'FRAUD pack'}`,
      `Join code: ${inviteCode}`,
      inviteLink ? `Web join: ${inviteLink}` : null,
      appInviteLink ? `App join: ${appInviteLink}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await Share.share({
        message: shareMessage,
        url: inviteLink ?? undefined,
      });
    } catch {
      Alert.alert('Share unavailable', 'Try sharing this pack again in a moment.');
    }
  }

  function openTab(tab: HubTabSlug) {
    setLastHubTab(tab);
    router.push(`/(tabs)/hub/${packId}/${tab}` as never);
  }

  useEffect(() => {
    if (lastHubTab !== activeTab) {
      setLastHubTab(activeTab);
    }
  }, [activeTab, lastHubTab, setLastHubTab]);

  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' && footer ? 'padding' : undefined}
      keyboardVerticalOffset={footer ? insets.top + 64 : 0}
    >
      <View style={styles.appBar}>
        <View style={styles.appBarLeft}>
          <HapticPressable
            accessibilityLabel="Open pack quick menu"
            style={styles.iconBtn}
            onPress={openQuickMenu}
          >
            <Menu color={COLORS.brand.gold} size={22} strokeWidth={1.8} />
          </HapticPressable>
          <Text style={styles.wordmark}>FRAUD</Text>
        </View>
        <View style={styles.appBarRight}>
          {pack ? (
            <HapticPressable
              accessibilityLabel="Open pack stats"
              style={styles.memberPill}
              onPress={() => openTab('stats')}
            >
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

      <View style={styles.topShell}>
        <View style={styles.packRail}>
          <View style={styles.packRailTop}>
            <View style={styles.packIconWrap}>
              <Users color={COLORS.brand.gold} size={22} strokeWidth={1.8} />
            </View>
            <View style={styles.packCopy}>
              <Text style={styles.packEyebrow}>{pack?.categoryLabel ?? 'Active pack'}</Text>
              <Text style={styles.packName}>{pack?.name ?? 'Unknown Pack'}</Text>
              <View style={styles.packMetaRow}>
                <MapPin color={COLORS.text.muted} size={12} strokeWidth={2} />
                <Text style={styles.packMetaText}>{locationLabel}</Text>
                <Text style={styles.packMetaDivider}>·</Text>
                <Text style={styles.packMetaText}>{pack?.latestActivityHint ?? 'Syncing'}</Text>
              </View>
            </View>
            <HapticPressable
              accessibilityLabel="Open pack settings"
              style={styles.settingsBtn}
              onPress={openSettings}
            >
              <Settings2 color={COLORS.text.muted} size={18} strokeWidth={1.8} />
            </HapticPressable>
          </View>

          <View style={styles.packSignalRow}>
            <View style={styles.packSignalChip}>
              <Hash color={COLORS.brand.gold} size={12} strokeWidth={2} />
              <Text style={styles.packSignalText}>{progressLabel}</Text>
            </View>
            <View style={styles.packSignalChip}>
              <Clock3 color={COLORS.text.secondary} size={12} strokeWidth={2} />
              <Text style={styles.packSignalText}>{minutesLabel}</Text>
            </View>
            <View style={styles.packSignalChip}>
              <Users color={COLORS.text.secondary} size={12} strokeWidth={2} />
              <Text style={styles.packSignalText}>{membersLabel}</Text>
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
                {strictLabel}
              </Text>
            </View>
            {isAdmin ? (
              <View style={styles.adminChipMuted}>
                <Text style={styles.adminChipMutedText}>Protocol owner</Text>
              </View>
            ) : null}
            {vaultAssetCount > 0 ? (
              <View style={styles.packSignalChip}>
                <Text style={styles.packSignalText}>
                  {vaultAssetCount} asset{vaultAssetCount === 1 ? '' : 's'} in vault
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.inviteRow}>
            <HapticPressable
              accessibilityLabel="View pack invite details"
              style={styles.inviteCodeCard}
              onPress={openInviteDetails}
            >
              <Text style={styles.inviteEyebrow}>Join code</Text>
              <Text style={styles.inviteCode}>{inviteCode ?? 'SYNCING'}</Text>
              <Text style={styles.inviteHint}>Tap to view invite details</Text>
            </HapticPressable>
            <HapticPressable
              accessibilityLabel="Share pack invite"
              style={styles.shareInviteBtn}
              onPress={() => void sharePackInvite()}
            >
              <Share2 color={COLORS.text.inverse} size={16} strokeWidth={1.9} />
              <Text style={styles.shareInviteText}>Share Pack</Text>
            </HapticPressable>
          </View>
        </View>

        <View style={styles.segmentedWrap}>
          {HUB_TABS.map((tab) => {
            const selected = tab.key === activeTab;
            const badge = resolvedTabBadges[tab.key];
            return (
              <HapticPressable
                key={tab.key}
                accessibilityLabel={`Open ${tab.label} tab`}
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
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingBottom: footerInset > 0 ? footerInset + SPACING.xl : SPACING.xl,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      >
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
              bottom: SPACING.sm,
            },
          ]}
        >
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

export function HubPlaceholderCard({
  icon = 'panel',
  title,
  body,
  cta,
  onPress,
}: {
  icon?: 'panel' | 'trophy' | 'shield';
  title: string;
  body: string;
  cta: string;
  onPress?: () => void;
}) {
  const Icon = icon === 'trophy' ? Trophy : icon === 'shield' ? ShieldAlert : LayoutPanelTop;

  return (
    <View style={styles.placeholderCard}>
      <View style={styles.placeholderIcon}>
        <Icon color={COLORS.brand.gold} size={22} strokeWidth={1.8} />
      </View>
      <Text style={styles.placeholderTitle}>{title}</Text>
      <Text style={styles.placeholderBody}>{body}</Text>
      <HapticPressable
        accessibilityLabel={cta}
        style={styles.placeholderCtaRow}
        onPress={onPress}
        disabled={!onPress}
      >
        <Text style={styles.placeholderCta}>{cta}</Text>
        <ChevronRight color={COLORS.brand.gold} size={16} strokeWidth={2} />
      </HapticPressable>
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
  topShell: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.lg,
    gap: SPACING.sm,
    backgroundColor: COLORS.bg.primary,
  },
  packRail: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  packRailTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  packIconWrap: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.ui.overlayBlue30,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packCopy: {
    flex: 1,
    gap: 2,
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
    gap: 6,
    flexWrap: 'wrap',
  },
  packMetaText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  packMetaDivider: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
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
    gap: 8,
    flexWrap: 'wrap',
  },
  packSignalChip: {
    minHeight: 30,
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
  inviteRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  inviteCodeCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayBlue30,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: 2,
  },
  inviteEyebrow: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  inviteCode: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  inviteHint: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '700',
  },
  shareInviteBtn: {
    minWidth: 118,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.brand.gold,
    paddingHorizontal: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  shareInviteText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  segmentedWrap: {
    flexDirection: 'row',
    gap: 6,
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
  scroll: {
    flex: 1,
  },
  sectionHead: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    gap: 4,
  },
  sectionTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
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
    paddingTop: SPACING.md,
    gap: SPACING.md,
  },
  contentWrapCompact: {
    paddingTop: SPACING.sm,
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
