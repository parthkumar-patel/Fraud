import type { TextProps } from 'react-native';
import { Text, StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '@/constants/tokens';

type Variant = 'hero' | 'h1' | 'h2' | 'h3' | 'body' | 'small' | 'micro' | 'mono';

interface ThemedTextProps extends TextProps {
  variant?: Variant;
  color?: string;
  caps?: boolean;
}

export function ThemedText({ variant = 'body', color, caps, style, ...props }: ThemedTextProps) {
  return (
    <Text
      style={[
        styles.base,
        variantStyles[variant],
        color ? { color } : undefined,
        caps ? styles.caps : undefined,
        style,
      ]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    color: COLORS.text.primary,
    fontFamily: TYPOGRAPHY.fonts.regular,
  },
  caps: {
    textTransform: 'uppercase',
    letterSpacing: TYPOGRAPHY.letterSpacing.headers,
  },
});

/* eslint-disable react-native/no-unused-styles */
// All variant styles are accessed dynamically via variantStyles[variant]
const variantStyles = StyleSheet.create({
  hero: {
    fontSize: TYPOGRAPHY.sizes.hero,
    fontFamily: TYPOGRAPHY.fonts.bold,
    fontWeight: '900',
    fontStyle: 'italic',
    lineHeight: TYPOGRAPHY.sizes.hero * 1.05,
  },
  h1: {
    fontSize: TYPOGRAPHY.sizes.h1,
    fontFamily: TYPOGRAPHY.fonts.bold,
    fontWeight: '700',
    lineHeight: TYPOGRAPHY.sizes.h1 * 1.2,
  },
  h2: {
    fontSize: TYPOGRAPHY.sizes.h2,
    fontFamily: TYPOGRAPHY.fonts.bold,
    fontWeight: '700',
    lineHeight: TYPOGRAPHY.sizes.h2 * 1.25,
  },
  h3: {
    fontSize: TYPOGRAPHY.sizes.h3,
    fontFamily: TYPOGRAPHY.fonts.bold,
    fontWeight: '600',
    lineHeight: TYPOGRAPHY.sizes.h3 * 1.3,
  },
  body: {
    fontSize: TYPOGRAPHY.sizes.body,
    fontFamily: TYPOGRAPHY.fonts.regular,
    lineHeight: TYPOGRAPHY.sizes.body * 1.5,
  },
  small: {
    fontSize: TYPOGRAPHY.sizes.small,
    fontFamily: TYPOGRAPHY.fonts.regular,
    lineHeight: TYPOGRAPHY.sizes.small * 1.4,
  },
  micro: {
    fontSize: TYPOGRAPHY.sizes.micro,
    fontFamily: TYPOGRAPHY.fonts.regular,
    lineHeight: TYPOGRAPHY.sizes.micro * 1.4,
  },
  mono: {
    fontSize: TYPOGRAPHY.sizes.small,
    fontFamily: TYPOGRAPHY.fonts.mono,
    lineHeight: TYPOGRAPHY.sizes.small * 1.4,
  },
});
