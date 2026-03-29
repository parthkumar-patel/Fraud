import { useMemo } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { HubPackProvider } from '@/components/hub/HubPackContext';
import { useHubChatPanel } from '@/components/hub/HubChatPanel';
import { HubPackScaffold, HubPlaceholderCard } from '@/components/hub/HubPackScaffold';
import type { HubTabSlug } from '@/store/challengeHubStore';

const VALID_TABS: HubTabSlug[] = ['chat', 'stats', 'vault', 'rules', 'feed'];

function normalizeHubTab(value: string | string[] | undefined): HubTabSlug {
  const candidate = typeof value === 'string' ? value : Array.isArray(value) ? value[0] : 'chat';
  return VALID_TABS.includes(candidate as HubTabSlug) ? (candidate as HubTabSlug) : 'chat';
}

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
      footerInset={chatPanel?.footerInset ?? 0}
    >
      {activeTab === 'chat' ? (
        (chatPanel?.body ?? null)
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
  const packId =
    typeof params.id === 'string'
      ? params.id
      : Array.isArray(params.id)
        ? (params.id[0] ?? '')
        : '';
  const activeTab = normalizeHubTab(params.tab);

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
          subtitle: 'This route is ready for pack proof cards and status badges.',
          cardTitle: 'Feed shell is in place',
          cardBody:
            'Proof cards will plug into this route without another routing rewrite. Status chips, author rows, and live inserts are next.',
          cardCta: 'Next task: realtime proof feed',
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

  return (
    <HubPackProvider packId={packId}>
      <HubPackTabContent activeTab={activeTab} screenCopy={screenCopy} />
    </HubPackProvider>
  );
}
