import type { ViewProps } from 'react-native';
import { View, StyleSheet } from 'react-native';
import { COLORS, RADIUS } from '@/constants/tokens';

interface CardProps extends ViewProps {
  glowColor?: string;
}

export function Card({ glowColor, style, children, ...props }: CardProps) {
  return (
    <View
      style={[
        styles.card,
        glowColor ? { borderColor: glowColor, borderWidth: 1 } : undefined,
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.bg.secondary,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    overflow: 'hidden',
  },
});

export default Card;
