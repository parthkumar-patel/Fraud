import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { HubFeedPanel } from '@/components/hub/HubFeedPanel';
import { HubPackProvider } from '@/components/hub/HubPackContext';
import { useHubChatPanel } from '@/components/hub/HubChatPanel';
import { HubPackScaffold, HubPlaceholderCard } from '@/components/hub/HubPackScaffold';
import { normalizeHubTab, type HubTabSlug } from '@/lib/hubTabs';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useAuthStore } from '@/store/authStore';
import { useAuthGate } from '@/hooks/useAuthGate';

function HubPackTabContent({
  activeTab,
  screenCopy,
}: {
  activeTab: HubTabSlug;
  screenCopy: {
    title: string;
    subtitle: string;
    cardTitle: string;
    cardBody: string;
    cardCta: string;
    icon: 'panel' | 'trophy' | 'shield';
  };
}) {
  const chatPanel = useHubChatPanel();

  return (
    <HubPackScaffold
      activeTab={activeTab}
      title={screenCopy.title}
      subtitle={screenCopy.subtitle}
      hideSectionHead={activeTab === 'chat'}
      footer={chatPanel?.footer ?? null}
      footerInset={activeTab === 'chat' ? (chatPanel?.footerInset ?? 0) : 0}
    >
      {activeTab === 'chat' ? (
        (chatPanel?.body ?? null)
      ) : activeTab === 'feed' ? (
        <HubFeedPanel />
      ) : (
        <HubPlaceholderCard
          icon={screenCopy.icon}
          title={screenCopy.cardTitle}
          body={screenCopy.cardBody}
          cta={screenCopy.cardCta}
        />
      )}
    </HubPackScaffold>
  );
}

export default function HubPackTabScreen() {
  const params = useLocalSearchParams<{ id?: string | string[]; tab?: string | string[] }>();
  const { session, isGuest } = useAuthStore();
  const { ensureAuthenticated } = useAuthGate();
  const packId =
    typeof params.id === 'string'
      ? params.id
      : Array.isArray(params.id)
        ? (params.id[0] ?? '')
        : '';
  const activeTab = normalizeHubTab(params.tab);
  const redirectPath = packId ? `/(tabs)/hub/${packId}/${activeTab}` : '/(tabs)/hub';

  const screenCopy = useMemo(() => {
    switch (activeTab) {
      case 'chat':
        return {
          title: 'Pack Chat',
          subtitle: 'Realtime member chat, system calls, and proof-share events live here.',
          cardTitle: '',
          cardBody: '',
          cardCta: '',
          icon: 'panel' as const,
        };
      case 'feed':
        return {
          title: 'Proof Feed',
          subtitle: 'Realtime proof submissions, captions, and review states for the full pack.',
          cardTitle: '',
          cardBody: '',
          cardCta: '',
          icon: 'trophy' as const,
        };
      case 'rules':
        return {
          title: 'The Protocol',
          subtitle: 'Rules and reckoning controls are staged for the next sprint slice.',
          cardTitle: 'Rules tab scaffolded',
          cardBody:
            'Strict mode, reckoning settings, and admin-only rule controls will reuse this exact pack shell and tab chrome.',
          cardCta: 'Next sprint: protocol controls',
          icon: 'shield' as const,
        };
      case 'vault':
        return {
          title: 'Vault',
          subtitle: 'Shared assets and uploads will slot into this route next sprint.',
          cardTitle: 'Vault shell scaffolded',
          cardBody:
            'Upload actions, shared resources, and pinned references can now land here without moving the pack header or segmented nav.',
          cardCta: 'Next sprint: shared assets',
          icon: 'panel' as const,
        };
      case 'stats':
      default:
        return {
          title: 'Pack Stats',
          subtitle: 'Aggregate progress and member breakdowns arrive in a follow-up slice.',
          cardTitle: 'Stats shell scaffolded',
          cardBody:
            'Pack analytics, streak comparisons, and fraud breakdowns will mount here on top of the stable pack routing structure.',
          cardCta: 'Next sprint: pack analytics',
          icon: 'trophy' as const,
        };
    }
  }, [activeTab]);

  if (!session || isGuest) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Sign in to open this pack</Text>
        <Text style={styles.body}>
          Pack chat, proof feed, and protocol controls require a real membership. You can still
          preview and join packs from Challenges first.
        </Text>
        <HapticPressable
          style={styles.primaryBtn}
          onPress={() => ensureAuthenticated(redirectPath)}
        >
          <Text style={styles.primaryBtnText}>Sign in to continue</Text>
        </HapticPressable>
      </View>
    );
  }

  if (!packId) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Pack not found</Text>
        <Text style={styles.body}>
          This Hub link is missing a valid pack ID. Open Challenges to pick an active pack.
        </Text>
        <HapticPressable
          style={styles.secondaryBtn}
          onPress={() => ensureAuthenticated('/(tabs)/hub')}
        >
          <Text style={styles.secondaryBtnText}>Back to Hub</Text>
        </HapticPressable>
      </View>
    );
  }

  return (
    <HubPackProvider packId={packId}>
      <HubPackTabContent activeTab={activeTab} screenCopy={screenCopy} />
    </HubPackProvider>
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
    minHeight: 46,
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
