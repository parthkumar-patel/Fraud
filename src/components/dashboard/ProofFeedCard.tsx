import { useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, useWindowDimensions } from 'react-native';
import type { NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { Image } from 'expo-image';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '@/constants/tokens';
import type { ProofFeedItem } from '@/hooks/useProofFeed';

const HERO_BLURHASH = 'L23I?w00~qRjM{IUWBj[00%M{';

interface ProofFeedCardProps {
  item: ProofFeedItem;
}

type BadgeStatus = 'approved' | 'rejected' | 'pending';

const BADGE_CONFIG: Record<BadgeStatus, { label: string; bg: string; color: string }> = {
  approved: { label: 'VERIFIED', bg: COLORS.brand.gold, color: COLORS.text.inverse },
  rejected: { label: 'INCOMPLETE', bg: COLORS.brand.red, color: COLORS.text.inverse },
  pending: { label: 'PENDING', bg: COLORS.bg.elevated, color: COLORS.text.secondary },
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const h = Math.floor(diff / 3_600_000);
  const m = Math.floor(diff / 60_000);
  if (h >= 1) return `${h}h ago`;
  if (m >= 1) return `${m}m ago`;
  return 'just now';
}

function formatPhotoDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export function ProofFeedCard({ item }: ProofFeedCardProps) {
  const { width: windowWidth } = useWindowDimensions();
  const carouselWidth = Math.min(windowWidth - SPACING.md * 2, windowWidth - 32);
  const badge = BADGE_CONFIG[item.status] ?? BADGE_CONFIG.pending;
  const displayName = item.users?.display_name ?? item.users?.username ?? 'Unknown';
  const durationMinutes =
    item.media_duration_sec !== null ? Math.max(1, Math.round(item.media_duration_sec / 60)) : null;
  const caption = durationMinutes
    ? `${durationMinutes} MIN SESSION. NO EXCUSES.`
    : 'LOCKED IN. DAILY PROOF SUBMITTED.';

  const slides =
    item.localPhotos && item.localPhotos.length > 0
      ? item.localPhotos
      : item.media_thumbnail_url || item.media_url
        ? [
            {
              uri: (item.media_thumbnail_url ?? item.media_url) as string,
              takenAt: item.created_at ?? item.session_date,
            },
          ]
        : [];

  const primaryDateIso = slides[0]?.takenAt ?? item.created_at ?? item.session_date;
  const dateLabel = formatPhotoDate(primaryDateIso);

  const [page, setPage] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const x = e.nativeEvent.contentOffset.x;
    const next = Math.round(x / carouselWidth);
    if (next !== page && next >= 0 && next < slides.length) {
      setPage(next);
    }
  }

  return (
    <View style={styles.card}>
      {slides.length > 0 ? (
        <View style={[styles.carouselWrap, { width: carouselWidth }]}>
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={carouselWidth}
            snapToAlignment="center"
            onMomentumScrollEnd={onScroll}
          >
            {slides.map((slide, index) => (
              <Image
                key={`${slide.uri}-${index}`}
                source={{ uri: slide.uri }}
                style={[styles.heroImage, { width: carouselWidth }]}
                contentFit="cover"
                placeholder={{ blurhash: HERO_BLURHASH }}
              />
            ))}
          </ScrollView>
          {slides.length > 1 ? (
            <View style={styles.dots}>
              {slides.map((_, i) => (
                <View
                  key={String(i)}
                  style={[styles.dot, i === page ? styles.dotActive : styles.dotInactive]}
                />
              ))}
            </View>
          ) : null}
        </View>
      ) : (
        <View style={[styles.heroImage, styles.thumbnailPlaceholder, { width: carouselWidth }]}>
          <Text style={styles.thumbnailIcon}>📸</Text>
        </View>
      )}

      <View style={styles.topOverlay}>
        <View style={styles.userChip}>
          <View style={styles.userDot} />
          <Text style={styles.userChipText}>
            {displayName.toUpperCase()} •{' '}
            {timeAgo(item.created_at ?? new Date().toISOString()).toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.dateRibbon}>
        <Text style={styles.dateRibbonText}>Taken {dateLabel}</Text>
      </View>

      <View style={styles.bottomOverlay}>
        <Text style={styles.caption} numberOfLines={2}>
          {`"${caption}"`}
        </Text>
        <View style={styles.bottomRight}>
          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
          </View>
          <View style={styles.reactions}>
            <Text style={styles.reaction}>♡</Text>
            <Text style={styles.reaction}>💬</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.bg.elevated,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    overflow: 'hidden',
    height: 380,
  },
  carouselWrap: {
    height: '100%',
    alignSelf: 'center',
  },
  heroImage: {
    height: '100%',
  },
  thumbnailPlaceholder: {
    backgroundColor: COLORS.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  thumbnailIcon: {
    fontSize: 36,
  },
  dots: {
    position: 'absolute',
    bottom: 88,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    backgroundColor: COLORS.brand.gold,
  },
  dotInactive: {
    backgroundColor: COLORS.ui.overlayWhite40,
  },
  topOverlay: {
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.md,
    right: SPACING.md,
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  userChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.ui.overlayBlack45,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  userDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: COLORS.brand.gold,
    backgroundColor: COLORS.bg.secondary,
  },
  userChipText: {
    color: COLORS.text.primary,
    fontWeight: '900',
    fontSize: TYPOGRAPHY.sizes.micro,
    letterSpacing: 0.5,
  },
  dateRibbon: {
    position: 'absolute',
    top: 56,
    left: SPACING.md,
    backgroundColor: COLORS.ui.overlayBlack45,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
  },
  dateRibbonText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  bottomOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: SPACING.md,
    backgroundColor: COLORS.ui.overlayBlack45,
  },
  bottomRight: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  caption: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  badge: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  badgeText: {
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  reactions: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  reaction: {
    fontSize: 24,
    color: COLORS.brand.gold,
  },
});
