import { View, Text, StyleSheet } from 'react-native';
import { colors } from '@/constants/tokens';

export default function SplashScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>FRAUD</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: colors.green,
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: 8,
  },
});
