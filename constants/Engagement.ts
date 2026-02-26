// Default inactivity window (hours) before sending a re-engagement reminder.
const DEFAULT_INACTIVITY_REENGAGEMENT_HOURS = 24;

// Reads configured inactivity window from env with safe numeric fallback.
function getInactivityHours() {
  const envValue = Number(process.env.EXPO_PUBLIC_INACTIVITY_REENGAGEMENT_HOURS);

  if (Number.isFinite(envValue) && envValue > 0) {
    return envValue;
  }

  return DEFAULT_INACTIVITY_REENGAGEMENT_HOURS;
}

// Exported inactivity window values used by reminder scheduling logic.
export const INACTIVITY_REENGAGEMENT_HOURS = getInactivityHours();
export const INACTIVITY_REENGAGEMENT_SECONDS = Math.round(INACTIVITY_REENGAGEMENT_HOURS * 60 * 60);
