import { useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, useWindowDimensions } from 'react-native';
import type { NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { Image } from 'expo-image';
import { Heart, MessageCircleMore, PencilLine, SendHorizontal, Trash2 } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '@/constants/tokens';
import type { ProofFeedItem } from '@/hooks/useProofFeed';
import {
  mapProofStatusToCard,
  mapProofStatusToDisplay,
  type ProofCardStatus,
} from '@/lib/challengeData';

const HERO_BLURHASH = 'L23I?w00~qRjM{IUWBj[00%M{';

interface ProofFeedCardProps {
  item: ProofFeedItem;
  onDelete?: () => void;
  onUpdateCaption?: (caption: string) => void;
}

const BADGE_CONFIG: Record<ProofCardStatus, { bg: string; color: string }> = {
  approved: { bg: COLORS.brand.gold, color: COLORS.text.inverse },
  rejected: { bg: COLORS.brand.red, color: COLORS.text.inverse },
  pending: { bg: COLORS.bg.elevated, color: COLORS.text.secondary },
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

export function ProofFeedCard({ item, onDelete, onUpdateCaption }: ProofFeedCardProps) {
  const { width: windowWidth } = useWindowDimensions();
  const carouselWidth = Math.min(windowWidth - SPACING.md * 2, windowWidth - 32);
  const badgeTone = mapProofStatusToCard(item.status);
  const badge = BADGE_CONFIG[badgeTone];
  const badgeLabel = mapProofStatusToDisplay(item.status);
  const displayName = item.users?.display_name ?? item.users?.username ?? 'Unknown';
  const durationMinutes =
    item.media_duration_sec !== null ? Math.max(1, Math.round(item.media_duration_sec / 60)) : null;
  const fallbackCaption = durationMinutes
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
  const commentSeed = item.isLocal
    ? ['Keep this one or add context before sharing it around.']
    : [];

  const [page, setPage] = useState(0);
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState<string[]>(commentSeed);
  const [draftComment, setDraftComment] = useState('');
  const [isCommenting, setIsCommenting] = useState(false);
  const [isEditingCaption, setIsEditingCaption] = useState(false);
  const [draftCaption, setDraftCaption] = useState(item.caption ?? '');
  const scrollRef = useRef<ScrollView>(null);

  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const x = e.nativeEvent.contentOffset.x;
    const next = Math.round(x / carouselWidth);
    if (next !== page && next >= 0 && next < slides.length) {
      setPage(next);
    }
  }

  function submitComment() {
    const next = draftComment.trim();
    if (!next) return;
    setComments((curr) => [next, ...curr].slice(0, 4));
    setDraftComment('');
  }

  function saveCaption() {
    onUpdateCaption?.(draftCaption);
    setIsEditingCaption(false);
  }

  const visibleCaption = item.caption?.trim() ? item.caption.trim() : fallbackCaption;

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
          <View style={styles.topOverlay}>
            <View style={styles.userChip}>
              <View style={styles.userDot} />
              <Text style={styles.userChipText}>
                {displayName.toUpperCase()} •{' '}
                {timeAgo(item.created_at ?? new Date().toISOString()).toUpperCase()}
              </Text>
            </View>
            {onDelete ? (
              <HapticPressable
                accessibilityLabel="Remove proof entry"
                feedbackType="warning"
                style={styles.overlayAction}
                onPress={onDelete}
              >
                <Trash2 color={COLORS.brand.red} size={16} strokeWidth={2} />
              </HapticPressable>
            ) : null}
          </View>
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

      <View style={styles.content}>
        <View style={styles.metaRow}>
          <View style={styles.dateRibbon}>
            <Text style={styles.dateRibbonText}>Taken {dateLabel}</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.badgeText, { color: badge.color }]}>{badgeLabel}</Text>
          </View>
        </View>

        <Text style={styles.caption} numberOfLines={isEditingCaption ? undefined : 3}>
          {`"${visibleCaption}"`}
        </Text>

        <View style={styles.actionsRow}>
          <HapticPressable
            accessibilityLabel={liked ? 'Unlike proof' : 'Like proof'}
            feedbackType="light"
            style={[styles.actionBtn, liked && styles.actionBtnActive]}
            onPress={() => setLiked((curr) => !curr)}
          >
            <Heart
              color={liked ? COLORS.brand.gold : COLORS.text.secondary}
              size={16}
              strokeWidth={2}
              fill={liked ? COLORS.brand.gold : 'transparent'}
            />
            <Text style={[styles.actionText, liked && styles.actionTextActive]}>
              {liked ? '1 like' : 'Like'}
            </Text>
          </HapticPressable>

          <HapticPressable
            accessibilityLabel="Open comments"
            feedbackType="light"
            style={[styles.actionBtn, isCommenting && styles.actionBtnActive]}
            onPress={() => setIsCommenting((curr) => !curr)}
          >
            <MessageCircleMore color={COLORS.text.secondary} size={16} strokeWidth={2} />
            <Text style={styles.actionText}>
              {comments.length > 0 ? `${comments.length} chat` : 'Chat'}
            </Text>
          </HapticPressable>

          {onUpdateCaption ? (
            <HapticPressable
              accessibilityLabel="Edit caption"
              feedbackType="light"
              style={[styles.actionBtn, isEditingCaption && styles.actionBtnActive]}
              onPress={() => {
                setDraftCaption(item.caption ?? '');
                setIsEditingCaption((curr) => !curr);
              }}
            >
              <PencilLine color={COLORS.text.secondary} size={16} strokeWidth={2} />
              <Text style={styles.actionText}>Caption</Text>
            </HapticPressable>
          ) : null}
        </View>

        {isEditingCaption ? (
          <View style={styles.editorCard}>
            <Text style={styles.editorLabel}>Personal caption</Text>
            <TextInput
              value={draftCaption}
              onChangeText={setDraftCaption}
              placeholder="Add your own context for this proof"
              placeholderTextColor={COLORS.text.muted}
              style={styles.input}
              multiline
              maxLength={120}
            />
            <View style={styles.editorActions}>
              <HapticPressable
                accessibilityLabel="Cancel caption edit"
                feedbackType="light"
                style={styles.ghostBtn}
                onPress={() => {
                  setDraftCaption(item.caption ?? '');
                  setIsEditingCaption(false);
                }}
              >
                <Text style={styles.ghostBtnText}>Cancel</Text>
              </HapticPressable>
              <HapticPressable
                accessibilityLabel="Save caption"
                feedbackType="success"
                style={styles.primaryBtn}
                onPress={saveCaption}
              >
                <Text style={styles.primaryBtnText}>Save caption</Text>
              </HapticPressable>
            </View>
          </View>
        ) : null}

        {isCommenting ? (
          <View style={styles.commentCard}>
            {comments.map((comment, index) => (
              <View key={`${comment}-${index}`} style={styles.commentBubble}>
                <Text style={styles.commentText}>{comment}</Text>
              </View>
            ))}
            <View style={styles.commentComposer}>
              <TextInput
                value={draftComment}
                onChangeText={setDraftComment}
                placeholder="Drop a note or accountability ping"
                placeholderTextColor={COLORS.text.muted}
                style={styles.commentInput}
              />
              <HapticPressable
                accessibilityLabel="Send comment"
                feedbackType="medium"
                style={styles.sendBtn}
                onPress={submitComment}
              >
                <SendHorizontal color={COLORS.text.inverse} size={15} strokeWidth={2} />
              </HapticPressable>
            </View>
          </View>
        ) : null}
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
    gap: SPACING.md,
    paddingBottom: SPACING.md,
  },
  carouselWrap: {
    height: 286,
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
    height: 286,
  },
  thumbnailIcon: {
    fontSize: 36,
  },
  topOverlay: {
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.md,
    right: SPACING.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  overlayAction: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.ui.overlayBlack45,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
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
    flexShrink: 1,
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
    flexShrink: 1,
  },
  dots: {
    position: 'absolute',
    bottom: SPACING.md,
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
  content: {
    paddingHorizontal: SPACING.md,
    gap: SPACING.md,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  dateRibbon: {
    backgroundColor: COLORS.bg.secondary,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
    flexShrink: 1,
  },
  dateRibbonText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  caption: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '800',
    lineHeight: 24,
    letterSpacing: 0.2,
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
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  actionBtnActive: {
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayGold20,
  },
  actionText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
  },
  actionTextActive: {
    color: COLORS.brand.gold,
  },
  editorCard: {
    gap: SPACING.sm,
    backgroundColor: COLORS.bg.secondary,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    padding: SPACING.md,
  },
  editorLabel: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  input: {
    minHeight: 74,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
    backgroundColor: COLORS.bg.primary,
    color: COLORS.text.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    fontSize: TYPOGRAPHY.sizes.small,
    textAlignVertical: 'top',
  },
  editorActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  ghostBtn: {
    flex: 1,
    height: 42,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  ghostBtnText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
  },
  primaryBtn: {
    flex: 1,
    height: 42,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.brand.gold,
  },
  primaryBtnText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  commentCard: {
    gap: SPACING.sm,
    backgroundColor: COLORS.bg.secondary,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    padding: SPACING.md,
  },
  commentBubble: {
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.bg.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite05,
  },
  commentText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  commentComposer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  commentInput: {
    flex: 1,
    height: 42,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite10,
    backgroundColor: COLORS.bg.primary,
    color: COLORS.text.primary,
    paddingHorizontal: SPACING.md,
    fontSize: TYPOGRAPHY.sizes.small,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
