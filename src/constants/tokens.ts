/**
 * FRAUD Design Tokens
 * Source of truth — all colours, spacing, typography from design system
 * See: project/02_design/design_tokens.md
 */

export const colors = {
  // Core
  bg: '#0A0A0A',
  surface: '#111111',
  surfaceElevated: '#1A1A1A',
  border: '#222222',
  borderSubtle: '#1A1A1A',

  // Brand green
  green: '#00FF94',
  greenDim: '#00CC76',
  greenMuted: 'rgba(0,255,148,0.12)',

  // Accent
  accent: '#00FF94',

  // Status
  fraud: '#FF3B3B',
  fraudMuted: 'rgba(255,59,59,0.15)',
  warning: '#FFB800',
  warningMuted: 'rgba(255,184,0,0.15)',
  success: '#00FF94',
  successMuted: 'rgba(0,255,148,0.12)',

  // Text
  text: '#FFFFFF',
  textSecondary: '#AAAAAA',
  textMuted: '#666666',
  textDisabled: '#444444',

  // Tier badge colours
  tierBronze: '#CD7F32',
  tierSilver: '#C0C0C0',
  tierGold: '#FFD700',
  tierPlatinum: '#E5E4E2',
  tierElite: '#00FF94',

  // Overlays
  overlay: 'rgba(0,0,0,0.7)',
  overlayLight: 'rgba(0,0,0,0.4)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
  '5xl': 64,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 9999,
} as const;

export const typography = {
  fontDisplay: 'SpaceGrotesk-Bold',
  fontBody: 'Inter',
  fontMono: 'SpaceMono',

  // Scale
  xs: 11,
  sm: 13,
  base: 15,
  md: 17,
  lg: 20,
  xl: 24,
  '2xl': 28,
  '3xl': 34,
  '4xl': 40,
  hero: 56,
} as const;

export const animation = {
  fast: 150,
  normal: 250,
  slow: 400,
  spring: { damping: 18, stiffness: 280 },
  springBouncy: { damping: 12, stiffness: 300 },
} as const;
