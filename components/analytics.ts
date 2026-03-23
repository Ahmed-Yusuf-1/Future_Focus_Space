/**
 * Lightweight analytics helper.
 *
 * Logs events to the console in development.
 * Swap the `sendEvent` implementation to forward to Firebase Analytics,
 * Amplitude, Segment, or any other provider without touching call sites.
 */

type EventProperties = Record<string, string | number | boolean | null | undefined>;

function sendEvent(name: string, props?: EventProperties): void {
  if (__DEV__) {
    console.log(`[analytics] ${name}`, props ?? {});
  }
  // TODO: forward to real analytics SDK, e.g.:
  // logEvent(firebaseAnalytics, name, props);
}

// ─── Auth funnel events ──────────────────────────────────────────────────────

/** Fired when a user initiates a sign-up attempt (email or Google). */
export function logSignupStart(method: 'email' | 'google'): void {
  sendEvent('signup_start', { method });
}

/** Fired when a new account is created and profile is stored. */
export function logSignupSuccess(method: 'email' | 'google'): void {
  sendEvent('signup_success', { method });
}

/**
 * Fired when sign-up fails.
 * `reason` is a coarse category (no PII) suitable for funnel analysis.
 */
export function logSignupFail(
  method: 'email' | 'google',
  reason:
    | 'email_in_use'
    | 'invalid_email'
    | 'weak_password'
    | 'validation_error'
    | 'google_cancelled'
    | 'google_play_unavailable'
    | 'google_in_progress'
    | 'google_config_mismatch'
    | 'network_or_unknown'
): void {
  sendEvent('signup_fail', { method, reason });
}
