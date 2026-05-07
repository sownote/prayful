import { generateThemeColors } from './themeEngine';
import type { ThemeOverride } from '../logic/specialEvents';

type ThemeInput = {
  fontSize: number;
  themeSeed: string;
  isDarkMode: boolean;
  themeOverride?: ThemeOverride;
  /** When set (1–31), preview that palette row instead of the seed-derived day. */
  paletteIndexOverride?: number | null;
  /** Swap background and accent (helps in bright sun or dim rooms). */
  invertColors?: boolean;
};

/** Flip the two-tone roles after generation (background ↔ primary). */
function invertTwoTonePalette(colors: {
  background: string;
  primary: string;
  text: string;
  mutedText: string;
  surface: string;
  onPrimary: string;
}) {
  const bg = colors.background;
  const pr = colors.primary;
  return {
    background: pr,
    primary: bg,
    text: bg,
    mutedText: bg,
    surface: pr,
    onPrimary: pr,
  };
}

export function createAppTheme({
  fontSize,
  themeSeed,
  isDarkMode,
  themeOverride,
  paletteIndexOverride,
  invertColors = false,
}: ThemeInput) {
  const generatedColors = generateThemeColors(themeSeed, isDarkMode, paletteIndexOverride);
  const eventColors =
    paletteIndexOverride != null
      ? undefined
      : isDarkMode
        ? themeOverride?.dark
        : themeOverride?.light;
  const merged = {
    ...generatedColors,
    ...(eventColors ?? {}),
  };
  const colors = invertColors ? invertTwoTonePalette(merged) : merged;

  return {
    colors,
    spacing: {
      xs: 4,
      sm: 8,
      md: 16,
      lg: 24,
      xl: 32,
    },
    typography: {
      body: fontSize,
      title: Math.round(fontSize * 1.5),
      caption: Math.max(12, Math.round(fontSize * 0.85)),
    },
    mode: isDarkMode ? 'dark' : 'light',
  } as const;
}

export type AppTheme = ReturnType<typeof createAppTheme>;
