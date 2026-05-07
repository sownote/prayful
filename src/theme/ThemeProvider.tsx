import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useAppStore } from '../hooks/useAppStore';
import { createAppTheme, type AppTheme } from './index';

const ThemeContext = createContext<AppTheme | null>(null);

type ThemeProviderProps = {
  children: ReactNode;
};

export function ThemeProvider({ children }: ThemeProviderProps) {
  const { fontSize, themeSeed, themeInvertColors } = useAppStore((state) => state.userProfile);
  const activeSpecialEvent = useAppStore((state) => state.activeSpecialEvent);
  const debugPaletteIndex = useAppStore((state) => state.debugPaletteIndex);
  const isDarkMode = useColorScheme() === 'dark';

  const theme = useMemo(
    () =>
      createAppTheme({
        fontSize,
        themeSeed,
        isDarkMode,
        themeOverride: activeSpecialEvent?.themeOverride,
        paletteIndexOverride: debugPaletteIndex,
        invertColors: themeInvertColors === true,
      }),
    [
      fontSize,
      themeSeed,
      themeInvertColors,
      isDarkMode,
      activeSpecialEvent?.themeOverride,
      debugPaletteIndex,
    ]
  );

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }

  return context;
}
