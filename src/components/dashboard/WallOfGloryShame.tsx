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

function getStatus(member: ChallengeMember, proofs: ProofSubmission[]): MemberStatus {
  const todayProof = proofs.find((p) => p.user_id === member.user_id && p.status === 'approved');
  if (todayProof && member.current_streak >= 3) return 'streak';
  if (todayProof) return 'verified';
  if (member.fraud_count > 0) return 'fraud';
  return 'incomplete';
}

const BORDER_COLOR: Record<MemberStatus, string> = {
  verified: COLORS.brand.green,
  fraud: COLORS.brand.red,
  streak: COLORS.brand.gold,
  incomplete: COLORS.border.default,
};

const GLOW_COLOR: Record<MemberStatus, string | null> = {
  verified: 'rgba(61,214,140,0.3)',
  fraud: 'rgba(255,77,77,0.25)',
  streak: 'rgba(230,168,23,0.3)',
  incomplete: null,
};

function WallAvatar({ item }: { item: WallItem }) {
  const { member, status } = item;
  const borderColor = BORDER_COLOR[status];
  const glowColor = GLOW_COLOR[status];
  const displayName = member.users?.display_name ?? member.users?.username ?? 'Unknown';
  const avatarUri = member.users?.avatar_url;

  return (
    <View style={avatarStyles.wrapper}>
      <View
        style={[
          avatarStyles.avatarRing,
          { borderColor },
          glowColor ? { shadowColor: glowColor, shadowRadius: 8, shadowOpacity: 1 } : null,
        ]}
      >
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
      <ThemedText
        variant="micro"
        style={[
          avatarStyles.name,
          status === 'fraud' && { color: COLORS.brand.red },
          status === 'streak' && { color: COLORS.brand.gold },
          status === 'incomplete' && { color: COLORS.text.muted },
        ]}
        caps
      >
        {status === 'fraud' ? 'Fraud?' : displayName.split(' ')[0]}
      </ThemedText>
    </View>
  );
}

export function WallOfGloryShame({ members, proofs }: WallOfGloryShameProps) {
  const wallItems: WallItem[] = members.map((m) => ({
    member: m,
    status: getStatus(m, proofs),
  }));

  // Sort: streak → verified → incomplete → fraud
  const sorted = [...wallItems].sort((a, b) => {
    const order: Record<MemberStatus, number> = {
      streak: 0,
      verified: 1,
      incomplete: 2,
      fraud: 3,
    };
    return order[a.status] - order[b.status];
  });

  return (
    <View style={styles.container}>
      <ThemedText variant="small" caps style={styles.sectionTitle}>
        Wall of Glory & Shame
      </ThemedText>
      <FlashList
        data={sorted}
        estimatedItemSize={80}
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
  },
  sectionTitle: {
    color: COLORS.text.primary,
    fontWeight: '700',
    letterSpacing: 2,
    paddingHorizontal: SPACING.xs,
  },
  listContent: {
    paddingRight: SPACING.md,
  },
});

const avatarStyles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    gap: 6,
    marginRight: SPACING.md,
    width: 64,
  },
  avatarRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 3,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 0 },
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: 26,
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
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  fraudStampText: {
    fontSize: 9,
    fontWeight: '900',
    color: COLORS.brand.red,
    letterSpacing: 1,
    transform: [{ rotate: '-6deg' }],
    textTransform: 'uppercase',
    textShadowColor: 'rgba(255,77,77,0.5)',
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
    letterSpacing: 1,
    textAlign: 'center',
  },
});
