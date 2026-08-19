import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, Link2, ShieldAlert, Users, X } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { useChallengeInvitePreview, useJoinChallengeInvite } from '@/hooks/useChallengeInvite';
import { useAuthStore } from '@/store/authStore';
import { useAuthGate } from '@/hooks/useAuthGate';

function normalizeInviteCode(value: string) {
  return value
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 8);
}

function describeDuration(durationType: string) {
  switch (durationType) {
    case 'monthly':
      return 'Monthly';
    case 'sprint_7':
      return '7 Day Sprint';
    case 'sprint_30':
      return '30 Day Sprint';
    case 'weekly':
    default:
      return 'Weekly';
  }
}

export default function JoinChallengeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string | string[] }>();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { user, isGuest } = useAuthStore();
  const { ensureAuthenticated } = useAuthGate();

  const initialCode = useMemo(() => {
    if (typeof params.code === 'string') return normalizeInviteCode(params.code);
    if (Array.isArray(params.code) && params.code[0]) return normalizeInviteCode(params.code[0]);
    return '';
  }, [params.code]);

  const [inviteCode, setInviteCode] = useState(initialCode);

  useEffect(() => {
    setInviteCode(initialCode);
  }, [initialCode]);

  const previewQuery = useChallengeInvitePreview(inviteCode, true);
  const joinChallenge = useJoinChallengeInvite(user?.id);

  const avatarUrl = user?.user_metadata?.['avatar_url'];
  const userInitial = (user?.email ?? 'U').charAt(0).toUpperCase();

  async function handleJoin() {
    if (!ensureAuthenticated(`/(tabs)/challenges/join?code=${inviteCode}`)) return;
    try {
      const result = await joinChallenge.mutateAsync(inviteCode);
      router.replace({
        pathname: '/(tabs)/hub/[id]/[tab]',
        params: {
          id: result.challenge_id,
          tab: 'chat',
        },
      });
    } catch {
      // Surface the mutation error card without throwing into the render tree.
    }
  }

  function goBack() {
    router.back();
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={insets.top + 48}
    >
      <View style={styles.appBar}>
        <HapticPressable accessibilityLabel="Back to challenges" onPress={goBack}>
          <ArrowLeft color={COLORS.brand.gold} size={24} strokeWidth={1.8} />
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
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <Text style={styles.stepLabel}>Invite Entry</Text>
          <Text style={styles.title}>Join a Pack</Text>
          <Text style={styles.sub}>
            Paste the code your teammate shared and we’ll drop you into the hub.
          </Text>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Invite Code</Text>
          <View style={styles.codeRow}>
            <TextInput
              value={inviteCode}
              onChangeText={(value) => setInviteCode(normalizeInviteCode(value))}
              placeholder="XG92KLP"
              placeholderTextColor={COLORS.text.muted}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={8}
              style={styles.codeInput}
            />
            <View style={styles.codeIconWrap}>
              <Link2 color={COLORS.brand.gold} size={18} strokeWidth={2} />
            </View>
          </View>
        </View>

        {previewQuery.isFetching ? (
          <View style={styles.stateCard}>
            <ActivityIndicator color={COLORS.brand.gold} />
            <Text style={styles.stateTitle}>Checking invite…</Text>
            <Text style={styles.stateBody}>Verifying the pack before we let you in.</Text>
          </View>
        ) : null}

        {previewQuery.isError ? (
          <View style={styles.stateCard}>
            <View style={styles.errorIconWrap}>
              <X color={COLORS.brand.red} size={18} strokeWidth={2.2} />
            </View>
            <Text style={styles.stateTitle}>Preview unavailable</Text>
            <Text style={styles.stateBody}>
              {previewQuery.error.message || 'We could not verify that invite right now.'}
            </Text>
          </View>
        ) : null}

        {previewQuery.data ? (
          <View style={styles.previewCard}>
            <View style={styles.previewHeader}>
              <Text style={styles.previewTitle}>{previewQuery.data.name}</Text>
              {previewQuery.data.strict_mode ? (
                <View style={styles.strictChip}>
                  <ShieldAlert color={COLORS.text.inverse} size={12} strokeWidth={2} />
                  <Text style={styles.strictChipText}>Strict</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.previewMeta}>
              {previewQuery.data.geofence_name ?? 'Private zone'} ·{' '}
              {describeDuration(previewQuery.data.duration_type)}
            </Text>
            <Text style={styles.previewCadence}>
              {previewQuery.data.sessions_per_week} sessions / week ·{' '}
              {previewQuery.data.min_session_minutes} min each
            </Text>
            {previewQuery.data.description ? (
              <Text style={styles.previewDescription}>{previewQuery.data.description}</Text>
            ) : null}
            <View style={styles.memberRow}>
              <Users color={COLORS.brand.gold} size={16} strokeWidth={1.9} />
              <Text style={styles.memberRowText}>
                {previewQuery.data.member_count}{' '}
                {previewQuery.data.member_count === 1 ? 'member' : 'members'} already inside
              </Text>
            </View>
          </View>
        ) : null}

        {!previewQuery.isFetching && inviteCode.length >= 6 && !previewQuery.data ? (
          <View style={styles.stateCard}>
            <View style={styles.errorIconWrap}>
              <X color={COLORS.brand.red} size={18} strokeWidth={2.2} />
            </View>
            <Text style={styles.stateTitle}>Invite not found</Text>
            <Text style={styles.stateBody}>
              That code does not match an active pack. Double-check the code and try again.
            </Text>
          </View>
        ) : null}

        {joinChallenge.isError ? (
          <View style={styles.stateCard}>
            <View style={styles.errorIconWrap}>
              <X color={COLORS.brand.red} size={18} strokeWidth={2.2} />
            </View>
            <Text style={styles.stateTitle}>Could not join pack</Text>
            <Text style={styles.stateBody}>{joinChallenge.error.message}</Text>
          </View>
        ) : null}

        {isGuest ? (
          <View style={styles.guestCard}>
            <Text style={styles.guestTitle}>Sign in required</Text>
            <Text style={styles.guestBody}>
              Joining a pack creates a real membership row, so guest mode can only preview the
              invite.
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: tabBarHeight + 10,
          },
        ]}
      >
        <HapticPressable
          style={[
            styles.joinBtn,
            (!previewQuery.data || joinChallenge.isPending) && styles.joinBtnDisabled,
          ]}
          onPress={handleJoin}
          disabled={!previewQuery.data || joinChallenge.isPending}
        >
          <Text style={styles.joinBtnText}>
            {joinChallenge.isPending ? 'Joining Pack...' : 'Join Pack'}
          </Text>
          <ArrowRight color={COLORS.text.inverse} size={18} strokeWidth={2.3} />
        </HapticPressable>
      </View>
    </KeyboardAvoidingView>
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
  content: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.xl,
    gap: SPACING.lg,
  },
  scroll: {
    flex: 1,
  },
  hero: {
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
  },
  sub: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.body,
    lineHeight: 24,
  },
  fieldGroup: {
    gap: SPACING.sm,
  },
  fieldLabel: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.6,
  },
  codeRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    alignItems: 'center',
  },
  codeInput: {
    flex: 1,
    minHeight: 56,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    color: COLORS.text.primary,
    paddingHorizontal: SPACING.md,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    letterSpacing: 3,
  },
  codeIconWrap: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewCard: {
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.bg.elevated,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    padding: SPACING.lg,
    gap: 10,
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
    alignItems: 'center',
  },
  previewTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: -0.6,
    flex: 1,
  },
  strictChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.brand.red,
  },
  strictChipText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  previewMeta: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  previewCadence: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '700',
  },
  previewDescription: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  memberRowText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
  },
  stateCard: {
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.bg.elevated,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    padding: SPACING.lg,
    gap: 10,
    alignItems: 'flex-start',
  },
  stateTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
  },
  stateBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  errorIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.ui.overlayRed40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestCard: {
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    padding: SPACING.lg,
    gap: 8,
  },
  guestTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  guestBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    backgroundColor: COLORS.bg.overlay,
  },
  joinBtn: {
    height: 60,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  joinBtnDisabled: {
    opacity: 0.45,
  },
  joinBtnText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
