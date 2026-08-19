import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, MapPinned, Minus, Plus, Target, X } from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import { getStoredPoints } from '@/lib/challengeGeofence';
import {
  type ChallengeDurationType,
  useChallengeCreationStore,
} from '@/store/challengeCreationStore';
import { useAuthStore } from '@/store/authStore';
import { useAuthGate } from '@/hooks/useAuthGate';

const DURATION_OPTIONS: {
  value: ChallengeDurationType;
  label: string;
  sublabel: string;
}[] = [
  { value: 'weekly', label: 'Weekly', sublabel: '7 day reset' },
  { value: 'monthly', label: 'Monthly', sublabel: '30 day grind' },
  { value: 'sprint_7', label: 'Sprint 7', sublabel: 'Fast challenge' },
  { value: 'sprint_30', label: 'Sprint 30', sublabel: 'Long arc' },
];

export default function CreateChallengeStep1Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { user, isGuest } = useAuthStore();
  const { ensureAuthenticated } = useAuthGate();
  const avatarUrl = user?.user_metadata?.['avatar_url'];
  const userInitial = (user?.email ?? 'U').charAt(0).toUpperCase();

  const draft = useChallengeCreationStore((state) => state.draft);
  const updateDraft = useChallengeCreationStore((state) => state.updateDraft);
  const setDurationType = useChallengeCreationStore((state) => state.setDurationType);
  const setSessionsPerWeek = useChallengeCreationStore((state) => state.setSessionsPerWeek);
  const setMinSessionMinutes = useChallengeCreationStore((state) => state.setMinSessionMinutes);
  const applyRecNorthTemplate = useChallengeCreationStore((state) => state.applyRecNorthTemplate);

  const isValid = draft.name.trim().length >= 3;
  const geofencePoints = getStoredPoints(draft.geofencePolygon);
  const hasSavedGeofence = geofencePoints.length >= 3;
  const geofenceLabel = draft.geofenceName ?? (hasSavedGeofence ? 'Custom Zone' : 'Choose a gym');

  function closeFlow() {
    router.replace('/(tabs)/challenges');
  }

  function goNext() {
    if (!isValid) return;
    router.push('/(tabs)/challenges/create/step2');
  }

  function openLocationStep() {
    router.push('/(tabs)/challenges/create/step2');
  }

  if (isGuest) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <View style={styles.appBar}>
          <HapticPressable accessibilityLabel="Close challenge creation" onPress={closeFlow}>
            <X color={COLORS.brand.gold} size={24} strokeWidth={1.8} />
          </HapticPressable>
          <Text style={styles.wordmark}>FRAUD</Text>
          <View />
        </View>
        <View style={styles.hero}>
          <Text style={styles.title}>Sign in to create a pack</Text>
          <Text style={styles.sub}>Guest mode can browse, but pack creation needs an account.</Text>
          <HapticPressable
            accessibilityLabel="Sign in to create a pack"
            style={styles.nextBtn}
            onPress={() => ensureAuthenticated('/(tabs)/challenges/create/step1')}
          >
            <Text style={styles.nextBtnText}>Sign in</Text>
          </HapticPressable>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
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
        contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <Text style={styles.stepLabel}>Step 01 / 03</Text>
          <Text style={styles.title}>New Challenge</Text>
          <Text style={styles.sub}>Define the ground rules for your group.</Text>
          <HapticPressable style={styles.templateBtn} onPress={applyRecNorthTemplate}>
            <Target color={COLORS.brand.gold} size={16} strokeWidth={1.8} />
            <Text style={styles.templateBtnText}>Use Starter Template</Text>
          </HapticPressable>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Challenge Name</Text>
          <TextInput
            value={draft.name}
            onChangeText={(name) => updateDraft({ name })}
            placeholder="e.g., THE 5AM CLUB"
            placeholderTextColor={COLORS.text.muted}
            style={styles.nameInput}
            autoCapitalize="characters"
            maxLength={36}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Duration</Text>
          <View style={styles.durationGrid}>
            {DURATION_OPTIONS.map((option) => {
              const selected = draft.durationType === option.value;
              return (
                <HapticPressable
                  key={option.value}
                  style={[styles.durationCard, selected && styles.durationCardSelected]}
                  onPress={() => setDurationType(option.value)}
                >
                  <Text style={[styles.durationTitle, selected && styles.durationTitleSelected]}>
                    {option.label}
                  </Text>
                  <Text
                    style={[styles.durationSublabel, selected && styles.durationSublabelSelected]}
                  >
                    {option.sublabel}
                  </Text>
                </HapticPressable>
              );
            })}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>The Goal</Text>
          <View style={styles.goalCard}>
            <CounterBlock
              label="Sessions"
              value={draft.sessionsPerWeek}
              onDecrement={() => setSessionsPerWeek(draft.sessionsPerWeek - 1)}
              onIncrement={() => setSessionsPerWeek(draft.sessionsPerWeek + 1)}
            />
            <Text style={styles.goalDivider}>×</Text>
            <CounterBlock
              label="Minutes"
              value={draft.minSessionMinutes}
              onDecrement={() => setMinSessionMinutes(draft.minSessionMinutes - 5)}
              onIncrement={() => setMinSessionMinutes(draft.minSessionMinutes + 5)}
            />
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Description</Text>
          <TextInput
            value={draft.description}
            onChangeText={(description) => updateDraft({ description })}
            placeholder="Optional: tell the pack what this challenge is about."
            placeholderTextColor={COLORS.text.muted}
            style={styles.descriptionInput}
            multiline
            textAlignVertical="top"
            maxLength={140}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Location Geofence</Text>
          <HapticPressable style={styles.mapPreview} onPress={openLocationStep}>
            <View style={styles.mapTexture} />
            <View style={styles.mapPreviewHeader}>
              <View style={styles.mapTag}>
                <MapPinned color={COLORS.brand.gold} size={12} strokeWidth={2} />
                <Text style={styles.mapTagText}>{geofenceLabel}</Text>
              </View>
              <View style={styles.mapReadyPill}>
                <Text style={styles.mapReadyPillText}>
                  {hasSavedGeofence ? 'Ready to refine' : 'Step 2 required'}
                </Text>
              </View>
            </View>
            <View style={styles.mapSketch}>
              <View style={styles.mapSketchGrid} />
              <View
                style={[styles.mapSketchShape, hasSavedGeofence && styles.mapSketchShapeActive]}
              >
                <View style={styles.mapSketchCenterDot} />
              </View>
            </View>
            <View style={styles.mapPreviewFooter}>
              <View style={styles.mapPreviewMeta}>
                <Text style={styles.mapPreviewSummary}>
                  {hasSavedGeofence
                    ? `${geofencePoints.length} vertices • ${draft.geofenceBufferM}m buffer`
                    : 'No perimeter saved yet'}
                </Text>
                <Text style={styles.mapPreviewCopy}>
                  Step 2 is where you search, draw, move, and resize the zone. This card is a
                  preview and shortcut, not the editor itself.
                </Text>
              </View>
              <View style={styles.mapPreviewBtn}>
                <Text style={styles.mapPreviewBtnText}>Edit Zone</Text>
              </View>
            </View>
          </HapticPressable>
        </View>

        <HapticPressable
          style={[styles.nextBtn, !isValid && styles.nextBtnDisabled]}
          onPress={goNext}
          disabled={!isValid}
        >
          <Text style={styles.nextBtnText}>Next Step</Text>
          <ArrowRight color={COLORS.text.inverse} size={18} strokeWidth={2.4} />
        </HapticPressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function CounterBlock({
  label,
  value,
  onDecrement,
  onIncrement,
}: {
  label: string;
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
}) {
  return (
    <View style={styles.counterBlock}>
      <View style={styles.counterHeader}>
        <HapticPressable style={styles.counterBtn} onPress={onDecrement}>
          <Minus color={COLORS.text.primary} size={16} strokeWidth={2.2} />
        </HapticPressable>
        <Text style={styles.counterValue}>{value}</Text>
        <HapticPressable style={[styles.counterBtn, styles.counterBtnGold]} onPress={onIncrement}>
          <Plus color={COLORS.text.inverse} size={16} strokeWidth={2.2} />
        </HapticPressable>
      </View>
      <Text style={styles.counterLabel}>{label}</Text>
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
    width: 40,
    height: 40,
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
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    gap: SPACING.xl,
  },
  hero: {
    gap: 8,
  },
  stepLabel: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  title: {
    color: COLORS.text.primary,
    fontSize: 32,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: -1,
  },
  sub: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
  },
  templateBtn: {
    marginTop: SPACING.sm,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayGold20,
  },
  templateBtnText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  fieldGroup: {
    gap: 12,
  },
  fieldLabel: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.8,
  },
  nameInput: {
    minHeight: 64,
    paddingHorizontal: 0,
    paddingVertical: 16,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.border.default,
    color: COLORS.text.primary,
    fontSize: 28,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: -0.6,
  },
  durationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  durationCard: {
    width: '48%',
    minHeight: 88,
    borderRadius: RADIUS.xl,
    borderWidth: 2,
    borderColor: COLORS.bg.secondary,
    backgroundColor: COLORS.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: SPACING.sm,
  },
  durationCardSelected: {
    borderColor: COLORS.brand.gold,
    backgroundColor: COLORS.ui.overlayGold20,
  },
  durationTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  durationTitleSelected: {
    color: COLORS.brand.gold,
  },
  durationSublabel: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  durationSublabelSelected: {
    color: COLORS.text.secondary,
  },
  goalCard: {
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.bg.elevated,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: SPACING.md,
  },
  goalDivider: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.h2,
    fontWeight: '900',
  },
  counterBlock: {
    flex: 1,
    alignItems: 'center',
    gap: 10,
  },
  counterHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  counterBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg.secondary,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  counterBtnGold: {
    backgroundColor: COLORS.brand.gold,
    borderColor: COLORS.brand.gold,
  },
  counterValue: {
    color: COLORS.text.primary,
    fontSize: 32,
    fontWeight: '900',
  },
  counterLabel: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  descriptionInput: {
    minHeight: 120,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    lineHeight: 22,
  },
  mapPreview: {
    height: 208,
    borderRadius: RADIUS.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    position: 'relative',
    justifyContent: 'space-between',
  },
  mapPreviewHeader: {
    marginTop: SPACING.md,
    marginHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  mapTexture: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.bg.elevated,
    opacity: 0.9,
  },
  mapSketch: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.lg,
    flex: 1,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.ui.overlayWhite05,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  mapTag: {
    marginTop: SPACING.md,
    marginLeft: SPACING.md,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayBlack60,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  mapTagText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  mapReadyPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayWhite05,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  mapReadyPillText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  mapSketchGrid: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.2,
    borderWidth: 1,
    borderColor: COLORS.ui.overlayWhite05,
  },
  mapSketchShape: {
    width: 120,
    height: 84,
    borderRadius: 28,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.ui.overlayWhite15,
    backgroundColor: COLORS.ui.overlayWhite05,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapSketchShapeActive: {
    borderColor: COLORS.brand.gold,
    backgroundColor: COLORS.ui.overlayGold20,
  },
  mapSketchCenterDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.brand.gold,
  },
  mapPreviewFooter: {
    padding: SPACING.md,
    flexDirection: 'row',
    gap: SPACING.md,
    alignItems: 'flex-end',
  },
  mapPreviewMeta: {
    flex: 1,
    gap: 6,
  },
  mapPreviewSummary: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  mapPreviewCopy: {
    flex: 1,
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  mapPreviewBtn: {
    minWidth: 86,
    height: 40,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  mapPreviewBtnText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  nextBtn: {
    minHeight: 60,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: SPACING.sm,
    shadowColor: COLORS.brand.gold,
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  nextBtnDisabled: {
    opacity: 0.45,
  },
  nextBtnText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
});
