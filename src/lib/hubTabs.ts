export type HubTabSlug = 'chat' | 'stats' | 'vault' | 'rules' | 'feed';

export interface HubTabBadge {
  count?: number;
  dot?: boolean;
}

export const HUB_TABS: { key: HubTabSlug; label: string; isFutureSlot?: boolean }[] = [
  { key: 'chat', label: 'Chat' },
  { key: 'stats', label: 'Stats', isFutureSlot: true },
  { key: 'vault', label: 'Vault', isFutureSlot: true },
  { key: 'rules', label: 'Rules', isFutureSlot: true },
  { key: 'feed', label: 'Feed' },
];

export function isHubTab(value: string): value is HubTabSlug {
  return HUB_TABS.some((tab) => tab.key === value);
}

export function normalizeHubTab(value: string | string[] | undefined): HubTabSlug {
  const candidate = typeof value === 'string' ? value : Array.isArray(value) ? value[0] : 'chat';
  return candidate && isHubTab(candidate) ? candidate : 'chat';
}
