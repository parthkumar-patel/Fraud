type AnalyticsPayload = Record<string, unknown>;

function stamp(event: string, payload?: AnalyticsPayload) {
  return {
    event,
    timestamp: new Date().toISOString(),
    ...payload,
  };
}

export function track(event: string, payload?: AnalyticsPayload) {
  // Centralized event emitter; replace with backend sink later.
  // Keep event available for dev inspection without console side effects.
  (globalThis as { __fraudAnalyticsLastEvent?: unknown }).__fraudAnalyticsLastEvent = stamp(
    event,
    payload,
  );
}

export const AuthEvents = {
  splashImpression: 'auth.splash_impression',
  authChoiceViewed: 'auth.choice_viewed',
  authChoiceSelected: 'auth.choice_selected',
  guestEntered: 'auth.guest_entered',
  authGateShown: 'auth.gate_shown',
  signInSuccess: 'auth.sign_in_success',
  signInFailed: 'auth.sign_in_failed',
  signUpSuccess: 'auth.sign_up_success',
  signUpFailed: 'auth.sign_up_failed',
  emailVerifyResent: 'auth.email_verify_resent',
  emailVerifiedClaimed: 'auth.email_verified_claimed',
} as const;
