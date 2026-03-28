import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="auth-choice" />
      <Stack.Screen name="sign-up" />
      <Stack.Screen name="email-sign-in" />
      <Stack.Screen name="email-sign-up" />
      <Stack.Screen name="email-verify-pending" />
      <Stack.Screen name="auth-error" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="reset-password" />
    </Stack>
  );
}
