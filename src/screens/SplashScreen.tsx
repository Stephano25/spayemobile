// src/screens/SplashScreen.tsx
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../config';

export default function SplashScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.logo}>SPaye</Text>
      <ActivityIndicator size="large" color={COLORS.primary} style={styles.spinner} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
  },
  logo: {
    fontSize: 48,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: 20,
  },
  spinner: {
    marginTop: 20,
  },
});