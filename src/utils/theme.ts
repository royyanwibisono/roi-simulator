export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'toho-gps-theme';

export const THEME_OPTIONS: ReadonlyArray<{ value: ThemePreference; label: string }> = [
  { value: 'light', label: 'Terang' },
  { value: 'dark', label: 'Gelap' },
  { value: 'system', label: 'Sistem' }
];

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

/** System follows the OS preference; explicit choices win. */
export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): ResolvedTheme {
  if (preference === 'system') return systemPrefersDark ? 'dark' : 'light';
  return preference;
}

/**
 * Reads a theme preference from a Zustand persist envelope (`{"state":{"theme":"dark"}}`).
 * Tolerates a bare preference string and falls back to `system` on anything unreadable.
 */
export function parseStoredTheme(raw: string | null): ThemePreference {
  if (!raw) return 'system';
  if (isThemePreference(raw)) return raw;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && 'state' in parsed) {
      const theme = (parsed as { state?: { theme?: unknown } }).state?.theme;
      if (isThemePreference(theme)) return theme;
    }
  } catch {
    /* Corrupt storage behaves like a first visit. */
  }
  return 'system';
}
