import { View, Text, StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY, SPACING } from '@/constants/tokens';

export default function MeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>My Profile</Text>
      <Text style={styles.sub}>Sprint S4</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  text: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '700',
  },
  sub: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.small,
  },
});
