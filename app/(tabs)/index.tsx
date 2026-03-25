import { View, Text, StyleSheet } from 'react-native';
import { colors } from '@/constants/tokens';

export default function DashboardScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>FRAUD Dashboard</Text>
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
  text: {
    color: colors.text,
    fontSize: 18,
  },
});
