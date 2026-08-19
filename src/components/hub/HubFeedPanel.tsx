import { StyleSheet, Text, View } from 'react-native';
import { Video } from 'lucide-react-native';
import { HubFeedCard } from '@/components/hub/HubFeedCard';
import { HubPlaceholderCard } from '@/components/hub/HubPackScaffold';
import { COLORS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useHubPackContext } from '@/components/hub/HubPackContext';
import { useHubFeed } from '@/hooks/useHubFeed';

export function HubFeedPanel() {
  const {
    pack,
    packId,
    isLoading: isPackLoading,
    isError: isPackError,
    errorMessage,
  } = useHubPackContext();
  const feedQuery = useHubFeed(packId);

  if (isPackLoading || feedQuery.isLoading) {
    return (
      <HubPlaceholderCard
        title="Syncing the proof feed"
        body="Pulling the latest verified, pending, and flagged proof submissions for this pack."
        cta="Realtime feed warming up"
      />
    );
  }

  if (isPackError || !pack) {
    return (
      <HubPlaceholderCard
        icon="shield"
        title="Pack access unavailable"
        body={
          errorMessage ?? 'You no longer have access to this pack or the pack could not be loaded.'
        }
        cta="Return to challenges"
      />
    );
  }

  if (feedQuery.isError) {
    return (
      <HubPlaceholderCard
        icon="shield"
        title="Proof feed failed to load"
        body={
          feedQuery.error instanceof Error
            ? feedQuery.error.message
            : 'The pack proof feed could not be loaded.'
        }
        cta="Retry"
        onPress={() => {
          void feedQuery.refetch();
        }}
      />
    );
  }

  if ((feedQuery.data?.length ?? 0) === 0) {
    return (
      <HubPlaceholderCard
        icon="trophy"
        title="No proof posted yet"
        body="The pack is live, but no one has dropped proof into the shared feed yet. New approved, pending, and flagged submissions will appear here in realtime."
        cta="Complete the next workout to seed the feed"
      />
    );
  }

  const photoCount = feedQuery.data?.filter((item) => item.mediaKind === 'photo').length ?? 0;

  return (
    <View style={styles.feedWrap}>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryText}>
          {feedQuery.data?.length ?? 0} proof{' '}
          {(feedQuery.data?.length ?? 0) === 1 ? 'entry' : 'entries'} in the pack feed
        </Text>
        {photoCount > 0 ? (
          <View style={styles.videoBadge}>
            <Video color={COLORS.brand.gold} size={13} strokeWidth={2} />
            <Text style={styles.videoBadgeText}>{photoCount} photo ready</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.feedList}>
        {(feedQuery.data ?? []).map((item) => (
          <HubFeedCard key={item.id} item={item} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  feedWrap: {
    gap: SPACING.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  summaryText: {
    flex: 1,
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  videoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayBlue30,
  },
  videoBadgeText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  feedList: {
    gap: SPACING.xl,
  },
});
