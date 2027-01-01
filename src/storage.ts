const MUTED_KEY = "save-indy:muted";

/**
 * Read the stored setting, treating unavailable storage (private browsing,
 * blocked cookies) as "not set" so the game still runs.
 * @returns Whether the player muted the sound on an earlier visit.
 */
export function loadMuted(): boolean {
  try {
    return globalThis.localStorage.getItem(MUTED_KEY) === "true";
  } catch {
    return false;
  }
}

/**
 * Store the setting, ignoring unavailable storage.
 * @param muted - Whether sound is off.
 */
export function saveMuted(muted: boolean): void {
  try {
    globalThis.localStorage.setItem(MUTED_KEY, String(muted));
  } catch {
    // The preference simply won't persist.
  }
}
