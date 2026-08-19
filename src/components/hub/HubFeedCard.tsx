import { useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Camera, Clock3, ShieldAlert, Sparkles, Video } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import type { HubFeedItem } from '@/hooks/useHubFeed';
import { useFlagFraudVote } from '@/hooks/useFlagFraudVote';
import { getProofMediaLabel } from '@/lib/media';

const HERO_BLURHASH = 'L23I?w00~qRjM{IUWBj[00%M{';
const REACTION_OPTIONS = [
  { emoji: '🔥', label: 'Hype' },
  { emoji: '👀', label: 'Watching' },
  { emoji: '💪', label: 'Respect' },
] as const;

const BADGE_STYLES = {
  approved: {
    bg: COLORS.brand.gold,
    color: COLORS.text.inverse,
    border: COLORS.border.highlight,
    glow: COLORS.brand.goldGlow,
  },
  rejected: {
    bg: COLORS.brand.red,
    color: COLORS.text.inverse,
    border: COLORS.border.fraud,
    glow: COLORS.brand.redGlow,
  },
  pending: {
    bg: COLORS.bg.secondary,
    color: COLORS.text.secondary,
    border: COLORS.border.default,
    glow: COLORS.ui.transparent,
  },
} as const;

function timeAgo(dateStr: string | null) {
  if (!dateStr) return 'just now';

  const diff = Date.now() - new Date(dateStr).getTime();
  const hours = Math.floor(diff / 3_600_000);
  const minutes = Math.floor(diff / 60_000);
  if (hours >= 1) return `${hours}h ago`;
  if (minutes >= 1) return `${minutes}m ago`;
  return 'just now';
}

function formatSessionDate(value: string) {
  try {
    return new Date(value).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      weekday: 'short',
    });
  } catch {
    return value;
  }
}

function formatDuration(seconds: number | null) {
  if (!seconds) return null;
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${minutes} min`;
}

function getFallbackCaption(item: HubFeedItem) {
  if (item.caption?.trim()) return item.caption.trim();

  if (item.mediaKind === 'video') {
    return 'Video proof shared with the pack.';
  }

  if (item.mediaKind === 'photo') {
    return 'Photo proof shared with the pack.';
  }

  return 'Proof media shared with the pack feed.';
}

export function HubFeedCard({ item }: { item: HubFeedItem }) {
  const [selectedReaction, setSelectedReaction] = useState<string | null>(null);
  const flagFraudVote = useFlagFraudVote();

  const displayName = item.users?.display_name ?? item.users?.username ?? 'Pack member';
  const durationLabel = formatDuration(item.media_duration_sec);
  const badge = BADGE_STYLES[item.badgeTone];
  const caption = getFallbackCaption(item);
  const sublabel = getProofMediaLabel(item.mediaKind);
  const mediaIcon = item.mediaKind === 'video' ? Video : Camera;

  const statusCopy = useMemo(() => {
    if (item.badgeLabel === 'VERIFIED') return 'Verified by the pack protocol.';
    if (item.badgeLabel === 'FRAUD') return 'Flagged as fraud and under enforcement.';
    return 'Pending review or waiting for the final check.';
  }, [item.badgeLabel]);

  const MediaIcon = mediaIcon;
  const fraudActionLabel =
    item.badgeLabel === 'FRAUD'
      ? 'Fraud confirmed'
      : item.flaggedByMe
        ? `Flagged by you${item.fraudVoteCount > 1 ? ` · ${item.fraudVoteCount} votes` : ''}`
        : item.fraudVoteCount > 0
          ? `Flag as Fraud · ${item.fraudVoteCount} votes`
          : 'Flag as Fraud';

  function confirmFraudFlag() {
    if (item.badgeLabel === 'FRAUD' || item.flaggedByMe) {
      return;
    }

    Alert.alert(
      'Flag this proof as fraud?',
      'This records one fraud vote for the current proof. You can only cast this vote once.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Flag proof',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await flagFraudVote.mutateAsync({
                challengeId: item.challenge_id,
                proofId: item.id,
              });

              if (result.alreadyFlagged) {
                Alert.alert('Already flagged', 'You have already flagged this proof.');
              }
            } catch (error) {
              Alert.alert(
                'Flag failed',
                error instanceof Error
                  ? error.message
                  : 'The proof could not be flagged right now.',
              );
            }
          },
        },
      ],
    );
  }

  return (
    <View style={[styles.card, { borderColor: badge.border, shadowColor: badge.glow }]}>
      <View style={styles.mediaWrap}>
        {item.displayThumbnailUrl ? (
          <Image
            source={{ uri: item.displayThumbnailUrl }}
            style={styles.heroImage}
            contentFit="cover"
            placeholder={{ blurhash: HERO_BLURHASH }}
          />
        ) : (
          <View style={styles.mediaPlaceholder}>
            <View style={styles.mediaPlaceholderIcon}>
              <MediaIcon color={COLORS.brand.gold} size={22} strokeWidth={2} />
            </View>
            <Text style={styles.mediaPlaceholderTitle}>{sublabel}</Text>
            <Text style={styles.mediaPlaceholderBody}>
              {item.mediaKind === 'video'
                ? 'Video preview is still syncing for this proof entry.'
                : item.mediaKind === 'photo'
                  ? 'Photo preview is still syncing for this proof entry.'
                  : 'Media is still syncing for this proof entry.'}
            </Text>
          </View>
        )}

        <View style={styles.topOverlay}>
          <View style={styles.authorChip}>
            <View style={styles.authorDot} />
            <Text style={styles.authorChipText}>
              {displayName.toUpperCase()} • {timeAgo(item.created_at).toUpperCase()}
            </Text>
          </View>
          <View style={styles.mediaChip}>
            <MediaIcon color={COLORS.brand.gold} size={13} strokeWidth={2} />
            <Text style={styles.mediaChipText}>{sublabel}</Text>
          </View>
        </View>

        <View style={styles.bottomOverlay}>
          <View style={styles.proofPill}>
            <Sparkles color={COLORS.brand.gold} size={14} strokeWidth={2} />
            <Text style={styles.proofPillText}>Pack proof</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.statusBadgeText, { color: badge.color }]}>{item.badgeLabel}</Text>
          </View>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.metadataRow}>
          <View style={styles.metaChip}>
            <Clock3 color={COLORS.text.muted} size={12} strokeWidth={2} />
            <Text style={styles.metaChipText}>{formatSessionDate(item.session_date)}</Text>
          </View>
          {durationLabel ? (
            <View style={styles.metaChip}>
              <Text style={styles.metaChipText}>{durationLabel}</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.caption}>{`"${caption}"`}</Text>
        <Text style={styles.statusCopy}>{statusCopy}</Text>

        <View style={styles.reactionRow}>
          {REACTION_OPTIONS.map((reaction) => {
            const active = selectedReaction === reaction.emoji;
            return (
              <HapticPressable
                key={`${item.id}:${reaction.emoji}`}
                style={[styles.reactionChip, active && styles.reactionChipActive]}
                onPress={() =>
                  setSelectedReaction((current) =>
                    current === reaction.emoji ? null : reaction.emoji,
                  )
                }
              >
                <Text style={styles.reactionEmoji}>{reaction.emoji}</Text>
                <Text style={[styles.reactionLabel, active && styles.reactionLabelActive]}>
                  {reaction.label}
                </Text>
              </HapticPressable>
            );
          })}
        </View>

        <HapticPressable
          accessibilityLabel={fraudActionLabel}
          feedbackType={item.flaggedByMe || item.badgeLabel === 'FRAUD' ? 'light' : 'warning'}
          style={[
            styles.fraudAction,
            (item.flaggedByMe || item.badgeLabel === 'FRAUD') && styles.fraudActionActive,
          ]}
          disabled={flagFraudVote.isPending || item.flaggedByMe || item.badgeLabel === 'FRAUD'}
          onPress={confirmFraudFlag}
        >
          <ShieldAlert color={COLORS.brand.red} size={14} strokeWidth={2} />
          <Text style={styles.fraudActionText}>
            {flagFraudVote.isPending ? 'Flagging…' : fraudActionLabel}
          </Text>
        </HapticPressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.bg.elevated,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    overflow: 'hidden',
    gap: SPACING.md,
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 12 },
    elevation: 6,
  },
  mediaWrap: {
    height: 288,
    backgroundColor: COLORS.bg.secondary,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  mediaPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    gap: SPACING.sm,
    backgroundColor: COLORS.bg.secondary,
  },
  mediaPlaceholderIcon: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayBlue30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaPlaceholderTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  mediaPlaceholderBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
    textAlign: 'center',
  },
  topOverlay: {
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.md,
    right: SPACING.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  authorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
    backgroundColor: COLORS.ui.overlayBlack50,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexShrink: 1,
  },
  authorDot: {
    width: 10,
    height: 10,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.brand.gold,
  },
  authorChipText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  mediaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
    backgroundColor: COLORS.ui.overlayBlack50,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  mediaChipText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  bottomOverlay: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    bottom: SPACING.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  proofPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayBlack50,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  proofPillText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  statusBadge: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  statusBadgeText: {
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  content: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
    gap: SPACING.md,
  },
  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  metaChip: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaChipText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
  },
  caption: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
    lineHeight: 32,
    letterSpacing: -0.4,
  },
  statusCopy: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.body,
    lineHeight: 24,
  },
  reactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  fraudAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.fraud,
    backgroundColor: COLORS.ui.transparent,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  fraudActionActive: {
    backgroundColor: COLORS.ui.overlayRed40,
  },
  fraudActionText: {
    color: COLORS.brand.red,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  reactionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  reactionChipActive: {
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayBlue30,
  },
  reactionEmoji: {
    fontSize: TYPOGRAPHY.sizes.small,
  },
  reactionLabel: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
  },
  reactionLabelActive: {
    color: COLORS.brand.gold,
  },
});
