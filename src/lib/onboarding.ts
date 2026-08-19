import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Href } from 'expo-router';
import { supabase } from '@/lib/supabase';

export const CURRENT_ONBOARDING_VERSION = 1;
export const ONBOARDING_STEPS = ['intro', 'permissions-primer', 'welcome-checklist'] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];
export type OnboardingStatus = 'required' | 'completed';

interface PersistedOnboardingProgress {
  step: OnboardingStep;
  updatedAt: string;
  version: number;
}

interface UserOnboardingRow {
  onboarding_completed_at: string | null;
  onboarding_version: number | null;
}

function getOnboardingStorageKey(userId: string) {
  return `fraud:onboarding:${CURRENT_ONBOARDING_VERSION}:${userId}`;
}

function isMissingColumnError(error: unknown, columnName: string) {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: string; message?: string };
  return candidate.code === '42703' && candidate.message?.includes(columnName) === true;
}

export function normalizeOnboardingStep(
  value: string | null | undefined,
  fallback: OnboardingStep = 'intro',
): OnboardingStep {
  return ONBOARDING_STEPS.find((step) => step === value) ?? fallback;
}

export function resolveOnboardingRoute(step?: OnboardingStep | null): Href {
  const normalizedStep = normalizeOnboardingStep(step ?? 'intro');

  switch (normalizedStep) {
    case 'permissions-primer':
      return '/(onboarding)/permissions-primer';
    case 'welcome-checklist':
      return '/(onboarding)/welcome-checklist';
    case 'intro':
    default:
      return '/(onboarding)/intro';
  }
}

export async function loadOnboardingProgress(
  userId: string,
): Promise<PersistedOnboardingProgress | null> {
  const raw = await AsyncStorage.getItem(getOnboardingStorageKey(userId));
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as PersistedOnboardingProgress;
    if (!parsed || parsed.version !== CURRENT_ONBOARDING_VERSION) {
      return null;
    }

    return {
      ...parsed,
      step: normalizeOnboardingStep(parsed.step),
    };
  } catch {
    return null;
  }
}

export async function persistOnboardingStep(userId: string, step: OnboardingStep) {
  const payload: PersistedOnboardingProgress = {
    step,
    updatedAt: new Date().toISOString(),
    version: CURRENT_ONBOARDING_VERSION,
  };

  await AsyncStorage.setItem(getOnboardingStorageKey(userId), JSON.stringify(payload));
}

export async function clearOnboardingProgress(userId: string) {
  await AsyncStorage.removeItem(getOnboardingStorageKey(userId));
}

export async function getUserOnboardingState(userId: string): Promise<{
  status: OnboardingStatus;
  step: OnboardingStep;
  source: 'server' | 'legacy-fallback';
}> {
  const { data, error } = await supabase
    .from('users')
    .select('onboarding_completed_at, onboarding_version')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    const isLegacySchema =
      isMissingColumnError(error, 'onboarding_completed_at') ||
      isMissingColumnError(error, 'onboarding_version');

    if (!isLegacySchema) {
      throw error;
    }

    await clearOnboardingProgress(userId);

    return {
      status: 'completed',
      step: 'intro',
      source: 'legacy-fallback',
    };
  }

  const onboarding = data as UserOnboardingRow | null;
  const isCompleted =
    !!onboarding?.onboarding_completed_at &&
    (onboarding.onboarding_version ?? 0) >= CURRENT_ONBOARDING_VERSION;

  if (isCompleted) {
    await clearOnboardingProgress(userId);

    return {
      status: 'completed',
      step: 'intro',
      source: 'server',
    };
  }

  const localProgress = await loadOnboardingProgress(userId);

  return {
    status: 'required',
    step: localProgress?.step ?? 'intro',
    source: 'server',
  };
}

export async function markOnboardingCompleted(userId: string) {
  const completedAt = new Date().toISOString();

  const { error } = await supabase
    .from('users')
    .update({
      onboarding_completed_at: completedAt,
      onboarding_version: CURRENT_ONBOARDING_VERSION,
    })
    .eq('id', userId);

  const isLegacySchema =
    isMissingColumnError(error, 'onboarding_completed_at') ||
    isMissingColumnError(error, 'onboarding_version');

  if (error && !isLegacySchema) {
    throw error;
  }

  await clearOnboardingProgress(userId);

  return {
    completedAt,
    persistedRemotely: !error,
  };
}
