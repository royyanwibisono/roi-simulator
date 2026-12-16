import { useThemeStore } from '../../store/useTheme';
import { THEME_OPTIONS } from '../../utils/theme';
import type { ThemePreference } from '../../utils/theme';
import { Icon } from './Icon';
import type { IconName } from './Icon';

const THEME_ICON: Record<ThemePreference, IconName> = {
  light: 'sun',
  dark: 'moon',
  system: 'monitor'
};

export function ThemeToggle() {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);

  return (
    <div className="seg" role="group" aria-label="Tema tampilan">
      {THEME_OPTIONS.map((option) => {
        const active = theme === option.value;
        return (
          <button
            key={option.value}
            type="button"
            className={`seg-btn px-2 ${active ? 'seg-btn-on' : ''}`}
            aria-pressed={active}
            aria-label={`Tema ${option.label}`}
            title={`Tema ${option.label}`}
            onClick={() => setTheme(option.value)}
          >
            <Icon name={THEME_ICON[option.value]} className="h-4 w-4" />
          </button>
        );
      })}
    </div>
  );
}
