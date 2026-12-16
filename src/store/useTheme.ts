import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { THEME_STORAGE_KEY, resolveTheme } from '../utils/theme';
import type { ResolvedTheme, ThemePreference } from '../utils/theme';
import { applyChartTheme } from '../utils/charts';

interface ThemeStore {
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
}

/**
 * Device preference, deliberately kept apart from the scenario store so it is
 * never exported with (or reset alongside) simulation data.
 */
export const useThemeStore = create<ThemeStore>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (theme) => set({ theme })
    }),
    {
      name: THEME_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ theme: state.theme })
    }
  )
);

const DARK_QUERY = '(prefers-color-scheme: dark)';

function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(DARK_QUERY).matches
    : false;
}

/** Resolves the active theme and keeps System mode in sync with OS changes. */
export function useResolvedTheme(): ResolvedTheme {
  const preference = useThemeStore((s) => s.theme);
  const [prefersDark, setPrefersDark] = useState(systemPrefersDark);

  useEffect(() => {
    const query = window.matchMedia(DARK_QUERY);
    const handleChange = (event: MediaQueryListEvent) => setPrefersDark(event.matches);
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);

  const resolved = resolveTheme(preference, prefersDark);
  applyChartTheme(resolved);
  return resolved;
}

/** Applies the resolved theme to <html> for CSS variables and theme-color. */
export function useThemeDocument(): ResolvedTheme {
  const resolved = useResolvedTheme();

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolved;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'dark' ? '#0A1220' : '#0B1526');
  }, [resolved]);

  return resolved;
}
