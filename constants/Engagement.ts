const DEFAULT_INACTIVITY_REENGAGEMENT_HOURS = 24;

function getInactivityHours() {
  const envValue = Number(process.env.EXPO_PUBLIC_INACTIVITY_REENGAGEMENT_HOURS);

  if (Number.isFinite(envValue) && envValue > 0) {
    return envValue;
  }

  return DEFAULT_INACTIVITY_REENGAGEMENT_HOURS;
}

export const INACTIVITY_REENGAGEMENT_HOURS = getInactivityHours();
export const INACTIVITY_REENGAGEMENT_SECONDS = Math.round(INACTIVITY_REENGAGEMENT_HOURS * 60 * 60);
