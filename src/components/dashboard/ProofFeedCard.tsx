import { useState } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { ThemedText } from '@/components/ui/ThemedText';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '@/constants/tokens';
import { supabase } from '@/lib/supabase';
import type { ProofFeedItem } from '@/hooks/useProofFeed';

interface ProofFeedCardProps {
  item: ProofFeedItem;
}

type BadgeStatus = 'approved' | 'rejected' | 'pending';

const BADGE_CONFIG: Record<BadgeStatus, { label: string; bg: string; color: string }> = {
  approved: { label: 'VERIFIED', bg: COLORS.brand.green, color: COLORS.text.inverse },
  rejected: { label: 'INCOMPLETE', bg: COLORS.border.default, color: COLORS.text.muted },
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

export function ProofFeedCard({ item }: ProofFeedCardProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const badge = BADGE_CONFIG[item.status] ?? BADGE_CONFIG.pending;
  const displayName = item.users?.display_name ?? item.users?.username ?? 'Unknown';
  const isVerified = item.status === 'approved';

  // Fetch signed URL for the thumbnail
  if (item.media_path && !signedUrl) {
    supabase.storage
      .from('proof-media')
      .createSignedUrl(item.media_path, 3600)
      .then(({ data }) => {
        if (data?.signedUrl) setSignedUrl(data.signedUrl);
      });
  }

  return (
    <View style={[styles.card, isVerified && styles.cardVerified]}>
      {/* Left: thumbnail */}
      <View style={styles.thumbnail}>
        {signedUrl ? (
          <Image source={{ uri: signedUrl }} style={styles.thumbnailImage} />
        ) : (
          <View style={[styles.thumbnailImage, styles.thumbnailPlaceholder]}>
            <Text style={styles.thumbnailIcon}>🎥</Text>
          </View>
        )}
      </View>

      {/* Right: content */}
      <View style={styles.content}>
        <View style={styles.topRow}>
          <ThemedText variant="small" style={styles.username}>
            {displayName}
          </ThemedText>
          <ThemedText variant="mono" color={COLORS.text.muted} style={styles.time}>
            {timeAgo(item.submitted_at)}
          </ThemedText>
        </View>

        <ThemedText variant="small" color={COLORS.text.secondary} style={styles.duration}>
          {item.session_duration_minutes} min session
        </ThemedText>

        {/* Bottom row: badge + reactions */}
        <View style={styles.bottomRow}>
          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
          </View>
          <View style={styles.reactions}>
            <Text style={styles.reaction}>🔥</Text>
            <Text style={styles.reaction}>👻</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.bg.secondary,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    overflow: 'hidden',
    gap: SPACING.md,
    padding: SPACING.md,
  },
  cardVerified: {
    borderLeftWidth: 3,
    borderLeftColor: COLORS.brand.gold,
  },
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    flexShrink: 0,
  },
  thumbnailImage: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.md,
  },
  thumbnailPlaceholder: {
    backgroundColor: COLORS.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbnailIcon: {
    fontSize: 24,
  },
  content: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  username: {
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  time: {
    fontSize: TYPOGRAPHY.sizes.micro,
  },
  duration: {
    fontSize: TYPOGRAPHY.sizes.micro,
    opacity: 0.7,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  badgeText: {
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  reactions: {
    flexDirection: 'row',
    gap: 4,
  },
  reaction: {
    fontSize: 14,
  },
});
