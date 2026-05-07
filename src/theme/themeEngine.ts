import { DAILY_PALETTE, PALETTE_DAY_COUNT } from './palette';

type TwoTonePalette = {
  background: string;
  surface: string;
  text: string;
  primary: string;
  onPrimary: string;
  mutedText: string;
};

function hexToRgb(hex: string) {
  const sanitized = hex.replace('#', '');
  const normalized =
    sanitized.length === 3
      ? sanitized
          .split('')
          .map((char) => `${char}${char}`)
          .join('')
      : sanitized;

  const parsed = Number.parseInt(normalized, 16);
  return {
    r: (parsed >> 16) & 255,
    g: (parsed >> 8) & 255,
    b: parsed & 255,
  };
}

function luminanceChannel(channel: number) {
  const normalized = channel / 255;
  return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

function isLightColor(hex: string) {
  const rgb = hexToRgb(hex);
  const luminance =
    0.2126 * luminanceChannel(rgb.r) +
    0.7152 * luminanceChannel(rgb.g) +
    0.0722 * luminanceChannel(rgb.b);
  return luminance > 0.6;
}

function getDayFromSeed(themeSeed: string) {
  const dateMatch = themeSeed.match(/(\d{4})-(\d{2})-(\d{2})$/);
  if (dateMatch) {
    const parsedDay = Number.parseInt(dateMatch[3], 10);
    if (!Number.isNaN(parsedDay) && parsedDay >= 1 && parsedDay <= 31) {
      return parsedDay;
    }
  }

  const numericSeed = Number.parseInt(themeSeed, 10);
  if (!Number.isNaN(numericSeed) && numericSeed >= 1 && numericSeed <= 31) {
    return numericSeed;
  }

  return new Date().getDate();
}

export function generateThemeColors(
  themeSeed: string,
  isDarkMode: boolean,
  paletteIndexOverride?: number | null
): TwoTonePalette {
  const fromSeed = getDayFromSeed(themeSeed);
  const day =
    paletteIndexOverride != null &&
    paletteIndexOverride >= 1 &&
    paletteIndexOverride <= PALETTE_DAY_COUNT
      ? paletteIndexOverride
      : fromSeed;
  const pair = (DAILY_PALETTE[day - 1] ?? DAILY_PALETTE[0]) as {
    background: string;
    primary: string;
  };

  let background: string = pair.background;
  let primary: string = pair.primary;

  if (isDarkMode && isLightColor(background)) {
    background = pair.primary;
    primary = pair.background;
  }

  return {
    background,
    primary,
    text: primary,
    mutedText: primary,
    surface: background,
    onPrimary: background,
  };
}
