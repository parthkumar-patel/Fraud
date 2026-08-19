export interface ProfileBadgeShell {
  id: string;
  label: string;
  icon: 'medal' | 'diamond' | 'shield' | 'moon' | 'globe' | 'lock';
  earned: boolean;
}

// Static shell only for S3. Persistence ships in a later sprint.
export const PROFILE_BADGE_SHELL: ProfileBadgeShell[] = [
  { id: 'early-bird', label: 'Early Bird', icon: 'medal', earned: true },
  { id: 'big-spender', label: 'Big Spender', icon: 'diamond', earned: true },
  { id: 'elite-100', label: 'Elite 100', icon: 'shield', earned: true },
  { id: 'night-owl', label: 'Night Owl', icon: 'moon', earned: false },
  { id: 'globalist', label: 'Globalist', icon: 'globe', earned: false },
  { id: 'iron-will', label: 'Iron Will', icon: 'lock', earned: false },
];
