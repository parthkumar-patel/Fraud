import { useMemo } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { ThemedText } from '@/components/ui/ThemedText';
import { COLORS, SPACING } from '@/constants/tokens';
import type { ChallengeMember } from '@/hooks/useDashboard';
import type { ProofSubmission } from '@/hooks/useDashboard';

type MemberStatus = 'verified' | 'fraud' | 'streak' | 'incomplete';

interface WallItem {
  member: ChallengeMember;
  status: MemberStatus;
}

interface WallOfGloryShameProps {
  members: ChallengeMember[];
  proofs: ProofSubmission[];
}

const STATUS_ORDER: Record<MemberStatus, number> = {
  streak: 0,
  verified: 1,
  incomplete: 2,
  fraud: 3,
};

function getStatus(member: ChallengeMember, proofs: ProofSubmission[]): MemberStatus {
  const todayProof = proofs.find((p) => p.user_id === member.user_id && p.status === 'approved');
  if (todayProof && (member.current_streak ?? 0) >= 3) return 'streak';
  if (todayProof) return 'verified';
  if (member.fraud_status && member.fraud_status !== 'clean') return 'fraud';
  return 'incomplete';
}

function getRingStyle(status: MemberStatus) {
  if (status === 'verified') return avatarStyles.avatarRingVerified;
  if (status === 'fraud') return avatarStyles.avatarRingFraud;
  if (status === 'streak') return avatarStyles.avatarRingStreak;
  return avatarStyles.avatarRingIncomplete;
}

function getNameStyle(status: MemberStatus) {
  if (status === 'verified') return avatarStyles.nameVerified;
  if (status === 'fraud') return avatarStyles.nameFraud;
  if (status === 'streak') return avatarStyles.nameStreak;
  return avatarStyles.nameIncomplete;
}

function WallAvatar({ item }: { item: WallItem }) {
  const { member, status } = item;
  const displayName = member.users?.display_name ?? member.users?.username ?? 'Unknown';
  const avatarUri = member.users?.avatar_url;

  return (
    <View style={avatarStyles.wrapper}>
      <View style={[avatarStyles.avatarRing, getRingStyle(status)]}>
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={avatarStyles.image} />
        ) : (
          <View style={[avatarStyles.image, avatarStyles.placeholder]}>
            <Text style={avatarStyles.initials}>{displayName.charAt(0).toUpperCase()}</Text>
          </View>
        )}

        {/* FRAUD stamp overlay */}
        {status === 'fraud' && (
          <View style={avatarStyles.fraudStamp} pointerEvents="none">
            <Text style={avatarStyles.fraudStampText}>FRAUD</Text>
          </View>
        )}

        {/* Streak badge */}
        {status === 'streak' && (
          <View style={avatarStyles.streakBadge}>
            <Text style={avatarStyles.streakEmoji}>🔥</Text>
          </View>
        )}
      </View>
      <ThemedText variant="micro" style={[avatarStyles.name, getNameStyle(status)]} caps>
        {status === 'fraud' ? 'Fraud?' : displayName.split(' ')[0]}
      </ThemedText>
    </View>
  );
}

export function WallOfGloryShame({ members, proofs }: WallOfGloryShameProps) {
  const sorted = useMemo<WallItem[]>(() => {
    const wallItems = members.map((member) => ({
      member,
      status: getStatus(member, proofs),
    }));

    return wallItems.sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);
  }, [members, proofs]);

  return (
    <View style={styles.container}>
      <ThemedText variant="small" caps style={styles.sectionTitle}>
        Wall of Glory & Shame
      </ThemedText>
      <FlashList
        data={sorted}
        horizontal
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => <WallAvatar item={item} />}
        keyExtractor={(item) => item.member.id}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.sm,
    paddingBottom: SPACING.xs,
  },
  sectionTitle: {
    color: COLORS.text.primary,
    fontWeight: '700',
    letterSpacing: 2,
    paddingHorizontal: SPACING.xs,
  },
  listContent: {
    paddingRight: SPACING.md,
    paddingLeft: SPACING.xs,
  },
});

const avatarStyles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    gap: 6,
    marginRight: SPACING.md + 2,
    width: 72,
  },
  avatarRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 3,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 0 },
  },
  avatarRingVerified: {
    borderColor: COLORS.brand.green,
    shadowColor: COLORS.brand.greenGlow,
    shadowRadius: 8,
    shadowOpacity: 1,
  },
  avatarRingFraud: {
    borderColor: COLORS.brand.red,
    shadowColor: COLORS.brand.redGlow,
    shadowRadius: 8,
    shadowOpacity: 1,
  },
  avatarRingStreak: {
    borderColor: COLORS.brand.gold,
    shadowColor: COLORS.brand.goldGlow,
    shadowRadius: 8,
    shadowOpacity: 1,
  },
  avatarRingIncomplete: {
    borderColor: COLORS.border.default,
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
  },
  placeholder: {
    backgroundColor: COLORS.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  fraudStamp: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.ui.overlayBlack50,
  },
  fraudStampText: {
    fontSize: 9,
    fontWeight: '900',
    color: COLORS.brand.red,
    letterSpacing: 1,
    transform: [{ rotate: '-6deg' }],
    textTransform: 'uppercase',
    textShadowColor: COLORS.ui.overlayRed50,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 4,
  },
  streakBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakEmoji: {
    fontSize: 12,
  },
  name: {
    fontWeight: '700',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  nameVerified: {},
  nameFraud: {
    color: COLORS.brand.red,
  },
  nameStreak: {
    color: COLORS.brand.gold,
  },
  nameIncomplete: {
    color: COLORS.text.muted,
  },
});
