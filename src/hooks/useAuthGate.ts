import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store/authStore';

export function useAuthGate() {
  const router = useRouter();
  const { session, isGuest, setPendingAuthActionPath } = useAuthStore();

  function ensureAuthenticated(pathAfterAuth?: string) {
    if (session && !isGuest) return true;
    setPendingAuthActionPath(pathAfterAuth ?? null);
    router.push('/(modals)/auth-required');
    return false;
  }

  return { ensureAuthenticated };
}
