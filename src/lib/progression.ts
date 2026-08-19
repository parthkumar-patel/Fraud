import { COLORS } from '@/constants/tokens';

export type ProgressionTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'elite';

export interface TierBand {
  minLevel: number;
  maxLevel: number | null;
  tier: ProgressionTier;
  title: string;
}

export const PROGRESSION_TIER_BANDS: TierBand[] = [
  { minLevel: 1, maxLevel: 10, tier: 'bronze', title: 'Rookie Fraudster' },
  { minLevel: 11, maxLevel: 20, tier: 'silver', title: 'Pack Member' },
  { minLevel: 21, maxLevel: 35, tier: 'gold', title: 'Grind Machine' },
  { minLevel: 36, maxLevel: 50, tier: 'platinum', title: 'Elite Fraudster' },
  { minLevel: 51, maxLevel: null, tier: 'elite', title: 'FRAUD Legend' },
];

function getBandForLevel(level: number | null | undefined): TierBand {
  const safeLevel = Math.max(1, level ?? 1);
  const matchedBand = PROGRESSION_TIER_BANDS.find(
    (band) => safeLevel >= band.minLevel && (band.maxLevel === null || safeLevel <= band.maxLevel),
  );

  if (matchedBand) {
    return matchedBand;
  }

  return {
    minLevel: 1,
    maxLevel: 10,
    tier: 'bronze',
    title: 'Rookie Fraudster',
  };
}

export function getTierForLevel(level: number | null | undefined): ProgressionTier {
  return getBandForLevel(level).tier;
}

export function getTitleForLevel(level: number | null | undefined): string {
  return getBandForLevel(level).title;
}

export function getTierColor(tier: string | null | undefined) {
  switch (tier) {
    case 'elite':
      return COLORS.tier.elite;
    case 'platinum':
      return COLORS.tier.platinum;
    case 'gold':
      return COLORS.tier.gold;
    case 'silver':
      return COLORS.tier.silver;
    case 'bronze':
    default:
      return COLORS.tier.bronze;
  }
}

export function formatFraudScore(value: number | null | undefined) {
  const safeValue = value ?? 0;
  const absValue = Math.abs(safeValue);

  if (absValue >= 1000) {
    const compact =
      absValue >= 10_000 ? (safeValue / 1000).toFixed(0) : (safeValue / 1000).toFixed(1);
    return `${compact.replace(/\.0$/, '')}k`;
  }

  return String(safeValue);
}

export function formatCurrencyCents(value: number | null | undefined) {
  const dollars = (value ?? 0) / 100;
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(dollars);
}

export function formatRankLabel(rank: number | null | undefined) {
  if (!rank || rank < 1) return '--';
  return `#${rank}`;
}

export function formatPercentileLabel(
  rank: number | null | undefined,
  total: number | null | undefined,
) {
  if (!rank || !total || total <= 0) return null;
  const percentile = Math.max(1, Math.round((rank / total) * 100));
  return `Top ${percentile}%`;
}

export function formatDeltaLabel(value: number | null | undefined, unit = 'XP') {
  const safeValue = value ?? 0;
  if (safeValue === 0) return `+0 ${unit}`;
  return `${safeValue > 0 ? '+' : ''}${safeValue} ${unit}`;
}
