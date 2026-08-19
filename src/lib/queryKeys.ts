export const queryKeys = {
  dashboard: (challengeId: string | null) => ['dashboard', challengeId] as const,
  activeSessions: (challengeId: string | null) => ['activeSessions', challengeId] as const,
  proofFeed: (challengeId: string | null) => ['proofFeed', challengeId] as const,
  ranks: (
    scope: 'my_pack' | 'ubc_wide',
    userId: string | null | undefined,
    packId: string | null = null,
  ) => ['ranks', scope, userId ?? null, packId] as const,
  meProfile: (userId: string | null | undefined) => ['meProfile', userId ?? null] as const,
  combatLog: (userId: string | null | undefined) => ['combatLog', userId ?? null] as const,
  activePenalty: (userId: string | null | undefined, challengeId: string | null = null) =>
    ['activePenalty', userId ?? null, challengeId] as const,
  challengeMember: (challengeId: string | null, userId: string | null | undefined) =>
    ['challengeMember', challengeId, userId ?? null] as const,
  challengesList: (userId: string | null | undefined) =>
    ['challenges', 'list', userId ?? null] as const,
  currentPack: (userId: string | null | undefined) =>
    ['challenges', 'currentPack', userId ?? null] as const,
  hubChat: (challengeId: string | null) => ['hub', 'chat', challengeId] as const,
  hubFeed: (challengeId: string | null) => ['hub', 'feed', challengeId] as const,
  hubStats: (challengeId: string | null) => ['hub', 'stats', challengeId] as const,
  hubVault: (challengeId: string | null) => ['hub', 'vault', challengeId] as const,
  hubVaultSignal: (challengeId: string | null) => ['hub', 'vaultSignal', challengeId] as const,
  reckoningQueue: (challengeId: string | null) => ['hub', 'reckoningQueue', challengeId] as const,
  hubMembers: (challengeId: string | null) => ['hub', 'members', challengeId] as const,
  hubMessageReactions: (challengeId: string | null) =>
    ['hub', 'messageReactions', challengeId] as const,
};
