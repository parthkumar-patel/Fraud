export type HubTabSlug = 'chat' | 'stats' | 'vault' | 'rules' | 'feed';

export interface HubTabBadge {
  count?: number;
  dot?: boolean;
}

export const HUB_TABS: { key: HubTabSlug; label: string }[] = [
  { key: 'chat', label: 'Chat' },
  { key: 'stats', label: 'Stats' },
  { key: 'vault', label: 'Vault' },
  { key: 'rules', label: 'Rules' },
  { key: 'feed', label: 'Feed' },
];

export function isHubTab(value: string): value is HubTabSlug {
  return HUB_TABS.some((tab) => tab.key === value);
}

export function normalizeHubTab(value: string | string[] | undefined): HubTabSlug {
  const candidate = typeof value === 'string' ? value : Array.isArray(value) ? value[0] : 'chat';
  return candidate && isHubTab(candidate) ? candidate : 'chat';
}
