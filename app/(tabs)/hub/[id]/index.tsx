import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { COLORS } from '@/constants/tokens';
import { useChallengeHubStore } from '@/store/challengeHubStore';

export default function HubPackIndexRedirect() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const packId =
    typeof params.id === 'string' ? params.id : Array.isArray(params.id) ? params.id[0] : '';
  const lastTab = useChallengeHubStore((state) =>
    packId ? (state.lastHubTabByPack[packId] ?? 'chat') : 'chat',
  );

  useEffect(() => {
    if (!packId) return;
    router.replace({
      pathname: '/(tabs)/hub/[id]/[tab]',
      params: { id: packId, tab: lastTab },
    } as never);
  }, [lastTab, packId, router]);

  return (
    <View style={styles.root}>
      <ActivityIndicator color={COLORS.brand.gold} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
