import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandSplashScreen } from '@/components/auth/BrandSplashScreen';
import { useAuthStore } from '@/store/authStore';
import { AuthEvents, track } from '@/lib/analytics';

export default function SplashScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { continueAsGuest } = useAuthStore();

  useEffect(() => {
    track(AuthEvents.splashImpression);
  }, []);

  function handleLogIn() {
    router.push('/(auth)/auth-choice');
  }

  function handleGuestMode() {
    track(AuthEvents.guestEntered, { source: 'splash' });
    continueAsGuest();
    router.replace('/(tabs)');
  }

  return (
    <BrandSplashScreen
      bottomInset={insets.bottom}
      onPrimaryPress={() => router.push('/(auth)/auth-choice')}
      onSecondaryPress={handleLogIn}
      onGuestPress={handleGuestMode}
    />
  );
}
