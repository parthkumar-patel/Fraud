import { Stack } from 'expo-router';

export default function ModalsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, presentation: 'fullScreenModal' }}>
      <Stack.Screen name="workout-timer" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="proof-camera" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="auth-required" options={{ presentation: 'transparentModal' }} />
    </Stack>
  );
}
