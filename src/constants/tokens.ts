/**
 * FRAUD Design Tokens — Single Source of Truth
 * Source: project/02_design/design_tokens.md
 * NEVER hardcode these values in components. Always import from here.
 */

export const COLORS = {
  bg: {
    primary: '#0D1117',
    secondary: '#161B22',
    elevated: '#1C2128',
    overlay: 'rgba(13,17,23,0.92)',
  },
  brand: {
    blue: '#002145',
    gold: '#E6A817',
    goldLight: '#F5C842',
    goldGlow: 'rgba(230,168,23,0.3)',
    red: '#FF4D4D',
    redGlow: 'rgba(255,77,77,0.25)',
    green: '#3DD68C',
    greenGlow: 'rgba(61,214,140,0.2)',
  },
  text: {
    primary: '#FFFFFF',
    secondary: '#C9D1D9',
    muted: '#484F58',
    inverse: '#0D1117',
  },
  border: {
    default: '#30363D',
    highlight: 'rgba(230,168,23,0.4)',
    fraud: 'rgba(255,77,77,0.5)',
    verified: 'rgba(61,214,140,0.4)',
  },
  ui: {
    white: '#FFFFFF',
    black: '#000000',
    transparent: 'transparent',
    googleBlue: '#4285F4',
    neutralMid: '#555555',
    overlayBlue30: 'rgba(0,33,69,0.3)',
    overlayBlue40: 'rgba(0,33,69,0.4)',
    overlayBlack45: 'rgba(0,0,0,0.45)',
    overlayBlack50: 'rgba(0,0,0,0.5)',
    overlayBlack60: 'rgba(0,0,0,0.6)',
    overlayBlack65: 'rgba(0,0,0,0.65)',
    overlayGreen10: 'rgba(61,214,140,0.1)',
    overlayGreen50: 'rgba(61,214,140,0.5)',
    overlayGold20: 'rgba(230,168,23,0.2)',
    overlayGold50: 'rgba(230,168,23,0.5)',
    overlayRed40: 'rgba(255,77,77,0.4)',
    overlayRed50: 'rgba(255,77,77,0.5)',
    overlayWhite05: 'rgba(255,255,255,0.05)',
    overlayWhite10: 'rgba(255,255,255,0.1)',
    overlayWhite15: 'rgba(255,255,255,0.15)',
    overlayWhite40: 'rgba(255,255,255,0.4)',
    overlayBorderDark80: 'rgba(22,27,34,0.8)',
  },
  tier: {
    bronze: '#CD7F32',
    silver: '#C0C0C0',
    gold: '#E6A817',
    platinum: '#E5E4E2',
    elite: '#002145',
  },
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  card: 24,
  full: 9999,
} as const;

export const TYPOGRAPHY = {
  fonts: {
    bold: 'Inter-Bold',
    regular: 'Inter-Regular',
    italic: 'Inter-Italic',
    mono: 'JetBrainsMono-Regular',
  },
  sizes: {
    hero: 72,
    h1: 32,
    h2: 24,
    h3: 18,
    body: 16,
    small: 13,
    micro: 11,
  },
  letterSpacing: {
    headers: 2,
  },
} as const;

export const ANIMATION = {
  spring: {
    snappy: { damping: 20, stiffness: 300 },
    bouncy: { damping: 15, stiffness: 200, mass: 0.8 },
    gentle: { damping: 30, stiffness: 150 },
  },
  slam: { damping: 12, stiffness: 400 },
  pulse: { duration: 1400 },
  goldPulse: { duration: 2000 },
} as const;
