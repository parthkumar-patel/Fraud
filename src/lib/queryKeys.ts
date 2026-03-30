export const queryKeys = {
  dashboard: (challengeId: string | null) => ['dashboard', challengeId] as const,
  activeSessions: (challengeId: string | null) => ['activeSessions', challengeId] as const,
  proofFeed: (challengeId: string | null) => ['proofFeed', challengeId] as const,
  challengeMember: (challengeId: string | null, userId: string | null | undefined) =>
    ['challengeMember', challengeId, userId ?? null] as const,
  challengesList: (userId: string | null | undefined) =>
    ['challenges', 'list', userId ?? null] as const,
  currentPack: (userId: string | null | undefined) =>
    ['challenges', 'currentPack', userId ?? null] as const,
  hubChat: (challengeId: string | null) => ['hub', 'chat', challengeId] as const,
  hubFeed: (challengeId: string | null) => ['hub', 'feed', challengeId] as const,
  hubStats: (challengeId: string | null) => ['hub', 'stats', challengeId] as const,
  hubMembers: (challengeId: string | null) => ['hub', 'members', challengeId] as const,
  hubMessageReactions: (challengeId: string | null) =>
    ['hub', 'messageReactions', challengeId] as const,
};
