import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Image,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Dumbbell,
  Gift,
  PencilLine,
  RefreshCw,
  Rocket,
  Share2,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import {
  CHALLENGE_STAKE_PRESETS,
  buildChallengeInviteDeepLink,
  buildChallengeInviteLink,
  createChallengeInviteCode,
  getStakeDescription,
} from '@/lib/challengeCreation';
import { useCreateChallenge } from '@/hooks/useCreateChallenge';
import { useAuthStore } from '@/store/authStore';
import { useChallengeCreationStore } from '@/store/challengeCreationStore';

const CTA_HEIGHT = 96;
type ConfettiPiece = {
  top: `${number}%`;
  left?: `${number}%`;
  right?: `${number}%`;
  size: number;
  rotate: `${number}deg`;
};

const CONFETTI_PIECES: ConfettiPiece[] = [
  { top: '24%', left: '18%', size: 10, rotate: '-12deg' },
  { top: '28%', right: '16%', size: 12, rotate: '18deg' },
  { top: '36%', left: '26%', size: 8, rotate: '32deg' },
  { top: '42%', right: '28%', size: 10, rotate: '-24deg' },
  { top: '48%', left: '54%', size: 12, rotate: '8deg' },
];

export default function CreateChallengeStep3Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const launchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [successAnim] = useState(() => new Animated.Value(0));
  const [showSuccess, setShowSuccess] = useState(false);
  const fallbackInviteCode = useMemo(() => createChallengeInviteCode(), []);

  const { user } = useAuthStore();
  const avatarUrl = user?.user_metadata?.['avatar_url'];
  const userInitial = (user?.email ?? 'U').charAt(0).toUpperCase();

  const draft = useChallengeCreationStore((state) => state.draft);
  const updateDraft = useChallengeCreationStore((state) => state.updateDraft);
  const resetDraft = useChallengeCreationStore((state) => state.resetDraft);
  const createChallenge = useCreateChallenge();

  useEffect(() => {
    if (!draft.inviteCode) {
      updateDraft({ inviteCode: fallbackInviteCode });
    }
  }, [draft.inviteCode, fallbackInviteCode, updateDraft]);

  useEffect(() => {
    if (!showSuccess) {
      successAnim.setValue(0);
      return;
    }

    Animated.spring(successAnim, {
      toValue: 1,
      tension: 80,
      friction: 9,
      useNativeDriver: true,
    }).start();

    return () => {
      successAnim.stopAnimation();
    };
  }, [showSuccess, successAnim]);

  useEffect(
    () => () => {
      if (launchTimeoutRef.current) clearTimeout(launchTimeoutRef.current);
    },
    [],
  );

  const inviteCode = draft.inviteCode ?? fallbackInviteCode;
  const inviteLink = buildChallengeInviteLink(inviteCode);
  const requiresCustomDescription = draft.stakeType === 'custom_vote';
  const hasCustomDescription = (draft.stakeDescription?.trim().length ?? 0) >= 8;
  const canLaunch =
    !!user?.id &&
    draft.name.trim().length >= 3 &&
    !!draft.geofencePolygon &&
    (!requiresCustomDescription || hasCustomDescription);

  const successScale = successAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.9, 1],
  });
  const successOpacity = successAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const launchNote = useMemo(() => {
    if (!draft.geofencePolygon) return 'Finish the map step before launching this pack.';
    if (requiresCustomDescription && !hasCustomDescription) {
      return 'Add the custom consequence so the pack knows the tax.';
    }
    if (draft.strictMode) return 'Strict Mode is on. Missed goals go straight to the tax flow.';
    return 'Challenge stays private until the first person joins.';
  }, [draft.geofencePolygon, draft.strictMode, hasCustomDescription, requiresCustomDescription]);

  async function closeFlow() {
    if (createChallenge.isPending) return;
    if (draft.name.trim() || draft.description.trim() || draft.geofencePolygon) {
      Alert.alert('Leave challenge setup?', 'Your draft will stay saved in case you come back.', [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Exit', style: 'destructive', onPress: () => router.replace('/(tabs)/challenges') },
      ]);
      return;
    }

    router.replace('/(tabs)/challenges');
  }

  function regenerateInviteCode() {
    updateDraft({ inviteCode: createChallengeInviteCode() });
  }

  async function shareInviteLink() {
    const appLink = buildChallengeInviteDeepLink(inviteCode);
    try {
      await Share.share({
        message: `Join my FRAUD pack: ${inviteLink}\nIf you already have the app, open: ${appLink}`,
        url: inviteLink,
      });
    } catch {
      Alert.alert('Share unavailable', 'Open the pack after launch and try sharing again.');
    }
  }

  async function launchPack() {
    if (!user?.id || !canLaunch || createChallenge.isPending) return;

    try {
      const result = await createChallenge.mutateAsync({
        draft: {
          ...draft,
          inviteCode,
          stakeDescription: getStakeDescription(draft.stakeType, draft.stakeDescription),
        },
        userId: user.id,
      });

      updateDraft({ inviteCode: result.inviteCode });
      setShowSuccess(true);

      launchTimeoutRef.current = setTimeout(() => {
        resetDraft();
        router.replace('/(tabs)/hub');
      }, 1200);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Pack launch failed. Check your connection.';
      Alert.alert('Could not launch pack', message);
    }
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.appBar}>
        <HapticPressable accessibilityLabel="Close challenge creation" onPress={closeFlow}>
          <X color={COLORS.brand.gold} size={24} strokeWidth={1.8} />
        </HapticPressable>
        <Text style={styles.wordmark}>FRAUD</Text>
        <View style={styles.avatarContainer}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Text style={styles.avatarInitial}>{userInitial}</Text>
            </View>
          )}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingBottom: CTA_HEIGHT + tabBarHeight + insets.bottom + 28,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.progressRow}>
          <View style={styles.progressFilled} />
          <View style={styles.progressFilled} />
          <View style={[styles.progressFilled, styles.progressGlow]} />
        </View>

        <View style={styles.hero}>
          <Text style={styles.stepLabel}>Step 03 / 03</Text>
          <Text style={styles.title}>Final Step: Define the Tax</Text>
          <Text style={styles.sub}>What happens to the frauds who miss their goal?</Text>
        </View>

        <View style={styles.cardStack}>
          {CHALLENGE_STAKE_PRESETS.map((preset) => {
            const selected = draft.stakeType === preset.type;
            const Icon =
              preset.type === 'ice_cream'
                ? Gift
                : preset.type === 'squats_reel'
                  ? Dumbbell
                  : PencilLine;

            return (
              <HapticPressable
                key={preset.type}
                style={[styles.stakeCard, selected && styles.stakeCardSelected]}
                onPress={() =>
                  updateDraft({
                    stakeType: preset.type,
                    stakeDescription:
                      preset.type === 'custom_vote'
                        ? draft.stakeDescription
                        : getStakeDescription(preset.type, null),
                  })
                }
              >
                <View style={[styles.stakeIconWrap, selected && styles.stakeIconWrapSelected]}>
                  <Icon
                    color={selected ? COLORS.text.inverse : COLORS.brand.gold}
                    size={24}
                    strokeWidth={2}
                  />
                </View>
                <View style={styles.stakeCopy}>
                  <View style={styles.stakeTitleRow}>
                    <Text style={styles.stakeTitle}>{preset.label}</Text>
                    {preset.badge ? (
                      <View style={styles.stakeBadge}>
                        <Text style={styles.stakeBadgeText}>{preset.badge}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.stakeSubtitle}>{preset.subtitle}</Text>
                </View>
              </HapticPressable>
            );
          })}
        </View>

        {requiresCustomDescription ? (
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Custom consequence</Text>
            <TextInput
              value={draft.stakeDescription ?? ''}
              onChangeText={(stakeDescription) => updateDraft({ stakeDescription })}
              placeholder="e.g., Buy coffees for the whole pack on Sunday reckoning."
              placeholderTextColor={COLORS.text.muted}
              style={styles.customInput}
              multiline
              textAlignVertical="top"
              maxLength={120}
            />
          </View>
        ) : null}

        <View style={styles.strictCard}>
          <View style={styles.strictIconWrap}>
            <ShieldAlert color={COLORS.brand.gold} size={22} strokeWidth={2} />
          </View>
          <View style={styles.strictCopy}>
            <Text style={styles.strictTitle}>Strict Mode</Text>
            <Text style={styles.strictBody}>
              Turn this on if missed sessions should go straight to tax with no soft landing.
            </Text>
          </View>
          <Switch
            value={draft.strictMode}
            onValueChange={(strictMode) => updateDraft({ strictMode })}
            trackColor={{ false: COLORS.bg.secondary, true: COLORS.brand.gold }}
            thumbColor={draft.strictMode ? COLORS.text.inverse : COLORS.text.primary}
            ios_backgroundColor={COLORS.bg.secondary}
          />
        </View>

        <View style={styles.inviteCard}>
          <Text style={styles.inviteLabel}>Your Invite Link</Text>
          <View style={styles.inviteRow}>
            <View style={styles.inviteValueWrap}>
              <Text style={styles.inviteValue} numberOfLines={1}>
                {inviteLink}
              </Text>
            </View>
            <HapticPressable style={styles.inviteAction} onPress={regenerateInviteCode}>
              <RefreshCw color={COLORS.brand.gold} size={18} strokeWidth={2.1} />
            </HapticPressable>
            <HapticPressable style={styles.inviteAction} onPress={shareInviteLink}>
              <Share2 color={COLORS.brand.gold} size={18} strokeWidth={2.1} />
            </HapticPressable>
          </View>
          <Text style={styles.inviteHelp}>{launchNote}</Text>
        </View>
      </ScrollView>

      <View
        style={[
          styles.ctaWrap,
          {
            paddingBottom: insets.bottom + 18,
          },
        ]}
      >
        <HapticPressable
          style={[
            styles.launchBtn,
            (!canLaunch || createChallenge.isPending) && styles.launchBtnDisabled,
          ]}
          onPress={launchPack}
          disabled={!canLaunch || createChallenge.isPending}
        >
          <Text style={styles.launchBtnText}>
            {createChallenge.isPending ? 'Launching Pack...' : 'Launch Pack & Invite Friends'}
          </Text>
          <Rocket color={COLORS.text.inverse} size={18} strokeWidth={2.2} />
        </HapticPressable>
      </View>

      {showSuccess ? (
        <View style={styles.successOverlay} pointerEvents="none">
          <Animated.View
            style={[
              styles.successCard,
              {
                opacity: successOpacity,
                transform: [{ scale: successScale }],
              },
            ]}
          >
            <View style={styles.successIconWrap}>
              <Sparkles color={COLORS.brand.gold} size={48} strokeWidth={1.8} />
            </View>
            <Text style={styles.successTitle}>Pack Created!</Text>
            <Text style={styles.successStamp}>NO FRAUDS ALLOWED</Text>
          </Animated.View>
          {CONFETTI_PIECES.map((piece, index) => {
            const placement = piece.left ? { left: piece.left } : { right: piece.right ?? '0%' };
            return (
              <Animated.View
                key={`${piece.top}-${piece.left ?? piece.right}-${index}`}
                style={[
                  styles.confettiPiece,
                  placement,
                  {
                    top: piece.top,
                    width: piece.size,
                    height: piece.size,
                    opacity: successOpacity,
                    transform: [
                      { rotate: piece.rotate },
                      {
                        translateY: successAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [-24, index * 18],
                        }),
                      },
                    ],
                  },
                ]}
              />
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
  },
  appBar: {
    height: 64,
    paddingHorizontal: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.bg.secondary,
    backgroundColor: COLORS.bg.primary,
  },
  wordmark: {
    color: COLORS.brand.gold,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -1,
    textShadowColor: COLORS.brand.goldGlow,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.brand.gold,
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    backgroundColor: COLORS.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  scroll: {
    flex: 1,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
  },
  progressFilled: {
    height: 6,
    flex: 1,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.brand.gold,
  },
  progressGlow: {
    shadowColor: COLORS.brand.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.48,
    shadowRadius: 10,
    elevation: 6,
  },
  hero: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.xl,
    marginBottom: SPACING.xl,
    gap: 8,
  },
  stepLabel: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.8,
  },
  title: {
    color: COLORS.text.primary,
    fontSize: 34,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: -1,
    lineHeight: 38,
  },
  sub: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.body,
    lineHeight: 24,
  },
  cardStack: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
  },
  stakeCard: {
    backgroundColor: COLORS.bg.elevated,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    padding: SPACING.lg,
    flexDirection: 'row',
    gap: SPACING.md,
    alignItems: 'center',
  },
  stakeCardSelected: {
    borderColor: COLORS.brand.gold,
    borderWidth: 2,
  },
  stakeIconWrap: {
    width: 54,
    height: 54,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stakeIconWrapSelected: {
    backgroundColor: COLORS.brand.gold,
  },
  stakeCopy: {
    flex: 1,
    gap: 6,
  },
  stakeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  stakeTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: -0.4,
  },
  stakeBadge: {
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.brand.red,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  stakeBadgeText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  stakeSubtitle: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  fieldGroup: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.xl,
    gap: SPACING.sm,
  },
  fieldLabel: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.6,
  },
  customInput: {
    minHeight: 104,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    color: COLORS.text.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    fontSize: TYPOGRAPHY.sizes.body,
    lineHeight: 22,
  },
  strictCard: {
    marginTop: SPACING.xl,
    marginHorizontal: SPACING.lg,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.bg.elevated,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  strictIconWrap: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  strictCopy: {
    flex: 1,
    gap: 4,
  },
  strictTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: -0.4,
  },
  strictBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  inviteCard: {
    marginTop: SPACING.xl,
    marginHorizontal: SPACING.lg,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  inviteLabel: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.6,
  },
  inviteRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    alignItems: 'center',
  },
  inviteValueWrap: {
    flex: 1,
    minHeight: 50,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
  },
  inviteValue: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
  },
  inviteAction: {
    width: 50,
    height: 50,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg.elevated,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  inviteHelp: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
    textAlign: 'center',
  },
  ctaWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    backgroundColor: COLORS.bg.overlay,
  },
  launchBtn: {
    height: 64,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    shadowColor: COLORS.brand.gold,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 10,
  },
  launchBtnDisabled: {
    opacity: 0.45,
  },
  launchBtnText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  successOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.bg.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successCard: {
    alignItems: 'center',
    gap: SPACING.md,
  },
  successIconWrap: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg.elevated,
    borderWidth: 1,
    borderColor: COLORS.brand.gold,
  },
  successTitle: {
    color: COLORS.text.primary,
    fontSize: 36,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: -1,
  },
  successStamp: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    backgroundColor: COLORS.brand.red,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
    transform: [{ rotate: '-6deg' }],
  },
  confettiPiece: {
    position: 'absolute',
    backgroundColor: COLORS.brand.gold,
    borderRadius: 3,
  },
});
