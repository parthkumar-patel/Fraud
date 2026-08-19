import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { HubFeedPanel } from '@/components/hub/HubFeedPanel';
import { HubPackProvider } from '@/components/hub/HubPackContext';
import { useHubChatPanel } from '@/components/hub/HubChatPanel';
import { HubPackScaffold, HubPlaceholderCard } from '@/components/hub/HubPackScaffold';
import { HubRulesPanel } from '@/components/hub/HubRulesPanel';
import { HubStatsPanel } from '@/components/hub/HubStatsPanel';
import { HubVaultPanel } from '@/components/hub/HubVaultPanel';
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
  const showChatComposer = activeTab === 'chat' && !!chatPanel?.footer;

  return (
    <HubPackScaffold
      activeTab={activeTab}
      title={screenCopy.title}
      subtitle={screenCopy.subtitle}
      hideSectionHead={activeTab === 'chat'}
      footer={showChatComposer ? (chatPanel?.footer ?? null) : null}
      footerInset={showChatComposer ? (chatPanel?.footerInset ?? 0) : 0}
    >
      {activeTab === 'chat' ? (
        (chatPanel?.body ?? null)
      ) : activeTab === 'feed' ? (
        <HubFeedPanel />
      ) : activeTab === 'stats' ? (
        <HubStatsPanel />
      ) : activeTab === 'vault' ? (
        <HubVaultPanel />
      ) : activeTab === 'rules' ? (
        <HubRulesPanel />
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
          subtitle:
            'Live rule controls, reckoning cadence, and risk previews for the current pack.',
          cardTitle: '',
          cardBody: '',
          cardCta: '',
          icon: 'shield' as const,
        };
      case 'vault':
        return {
          title: 'Vault',
          subtitle:
            'Shared images, PDFs, links, and pinned references for the full pack live here.',
          cardTitle: '',
          cardBody: '',
          cardCta: '',
          icon: 'panel' as const,
        };
      case 'stats':
      default:
        return {
          title: 'Pack Stats',
          subtitle: 'Live member pacing, streak ranking, and fraud-risk telemetry for this pack.',
          cardTitle: '',
          cardBody: '',
          cardCta: '',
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
