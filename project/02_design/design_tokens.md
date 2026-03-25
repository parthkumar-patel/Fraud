# FRAUD — Design Tokens (Single Source of Truth)
> Source: `files (1)/fraud.mdc` + `specs/Fraud techspec/FRAUD_TechSpec.md`
> These EXACT values must be in `src/tokens.ts`. Never hardcode these in components.

---

## Colors

```typescript
// src/tokens.ts
export const COLORS = {
  bg: {
    primary:   '#0D1117',  // main app background
    secondary: '#161B22',  // cards, surfaces, modals
    elevated:  '#1C2128',  // elevated cards
    overlay:   'rgba(13,17,23,0.92)',
  },
  brand: {
    blue:      '#002145',  // UBC Deep Blue
    gold:      '#E6A817',  // primary accent — always with glow shadow
    goldLight: '#F5C842',
    goldGlow:  'rgba(230,168,23,0.3)',   // 30% glow shadow on gold elements
    red:       '#FF4D4D',  // FRAUD alerts — slam animation on appear
    redGlow:   'rgba(255,77,77,0.25)',
    green:     '#3DD68C',  // verified / streak
    greenGlow: 'rgba(61,214,140,0.2)',
  },
  text: {
    primary:   '#FFFFFF',  // pure white
    secondary: '#C9D1D9',  // soft gray
    muted:     '#484F58',
    inverse:   '#0D1117',
  },
  border: {
    default:   '#30363D',  // subtle dividers
    highlight: 'rgba(230,168,23,0.4)',
    fraud:     'rgba(255,77,77,0.5)',
    verified:  'rgba(61,214,140,0.4)',
  },
} as const;
```

---

## Spacing

```typescript
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;
```

---

## Border Radius

```typescript
export const RADIUS = {
  sm:   8,
  md:   12,
  lg:   16,
  xl:   24,
  card: 24,   // ALL cards, buttons, avatars use 24px (from design brief)
  full: 9999,
} as const;
```

---

## Typography

```typescript
// Fonts to load via expo-font:
// - Inter-Bold (headers, ALL CAPS)
// - Inter-Regular (body text)
// - Inter-Italic (snarky/roast copy)
// - JetBrainsMono-Regular (stats, timestamps, GPS coords)

export const TYPOGRAPHY = {
  fonts: {
    bold:    'Inter-Bold',
    regular: 'Inter-Regular',
    italic:  'Inter-Italic',
    mono:    'JetBrainsMono-Regular',
  },
  sizes: {
    hero:  72,
    h1:    32,
    h2:    24,
    h3:    18,
    body:  16,
    small: 13,
    micro: 11,
  },
  letterSpacing: {
    headers: 2,   // +2px on ALL CAPS headers
  },
} as const;
```

---

## Animation

```typescript
export const ANIMATION = {
  spring: {
    snappy: { damping: 20, stiffness: 300 },      // nav transitions
    bouncy: { damping: 15, stiffness: 200, mass: 0.8 }, // proof card entrance
    gentle: { damping: 30, stiffness: 150 },      // modal slide
  },
  // FRAUD stamp slam (red alerts)
  slam: { damping: 12, stiffness: 400 },
  // Proof CTA pulse (every 3 seconds)
  pulse: { duration: 1400, scale: [1, 1.04, 1] },
  // Gold glow pulse (soft, 20% opacity)
  goldPulse: { duration: 2000, opacity: [0.2, 0.5, 0.2] },
} as const;
```

---

## Icon System

- Library: **Lucide React Native** — consistent 1.5px stroke weight
- Size scale: 16 / 20 / 24 / 28 / 32
- Always pair with text label in nav
- Standalone in dense UIs (proof cards, stat rows)

---

## Lottie Animation Files

| File | Used On |
|------|---------|
| `proof-verify.json` | Upload success — green checkmark burst |
| `confetti-gold.json` | Challenge launch, level-up, first proof |
| `flame-streak.json` | Avatar streak state, Home header |
| `fraud-stamp.json` | Fraud declaration — red rubber stamp slam |
| `gold-particles.json` | Monthly Wrapped background |
| `geofence-ping.json` | Geofence entry banner |

---

## Component Sizing Reference

| Component | Value |
|-----------|-------|
| Progress ring diameter | 280px |
| Shutter button diameter | 80px |
| Avatar (wall) | 48px |
| Avatar (profile) | 80px |
| Bottom nav height | 83px (with safe area) |
| Card border radius | 24px |
| Button border radius | 24px (full-pill for primary) |
| Tab bar icon size | 24px |

---

## Tier Badge Colors

| Tier | Color |
|------|-------|
| bronze | `#CD7F32` |
| silver | `#C0C0C0` |
| gold | `#E6A817` |
| platinum | `#E5E4E2` |
| elite | `#002145` |

---

*Source: fraud.mdc + FRAUD_TechSpec.md — always keep in sync with src/tokens.ts*
