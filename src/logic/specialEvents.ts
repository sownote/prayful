import i18n from '../i18n';

export type ThemeOverride = {
  light: { background: string; primary: string };
  dark: { background: string; primary: string };
};

export type SpecialEventData = {
  holidayName: string;
  prayerSnippet: string;
  themeOverride?: ThemeOverride;
};

type EventDefinition = {
  key: string;
  matches: (date: Date, region: string) => boolean;
  themeOverride?: ThemeOverride;
};

function dateKey(date: Date) {
  return date.toISOString().split('T')[0];
}

function easterDateUTC(year: number) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;

  return new Date(Date.UTC(year, month - 1, day));
}

function thanksgivingDateUTC(year: number) {
  const novemberFirst = new Date(Date.UTC(year, 10, 1));
  const dayOfWeek = novemberFirst.getUTCDay();
  const firstThursdayOffset = (4 - dayOfWeek + 7) % 7;
  const fourthThursdayDay = 1 + firstThursdayOffset + 21;
  return new Date(Date.UTC(year, 10, fourthThursdayDay));
}

const REGISTRY: EventDefinition[] = [
  {
    key: 'newYear',
    matches: (date) => date.getUTCMonth() === 0 && date.getUTCDate() === 1,
    themeOverride: {
      light: { background: '#FDF6E3', primary: '#B7791F' },
      dark: { background: '#1F2937', primary: '#F6AD55' },
    },
  },
  {
    key: 'independenceDay',
    matches: (date, region) =>
      region.toUpperCase() === 'US' && date.getUTCMonth() === 6 && date.getUTCDate() === 4,
    themeOverride: {
      light: { background: '#F8FAFC', primary: '#1D4ED8' },
      dark: { background: '#0B1220', primary: '#93C5FD' },
    },
  },
  {
    key: 'christmas',
    matches: (date) => date.getUTCMonth() === 11 && date.getUTCDate() === 25,
    themeOverride: {
      light: { background: '#F0FDF4', primary: '#166534' },
      dark: { background: '#0F1F17', primary: '#86EFAC' },
    },
  },
  {
    key: 'easter',
    matches: (date) => dateKey(date) === dateKey(easterDateUTC(date.getUTCFullYear())),
    themeOverride: {
      light: { background: '#F5F3FF', primary: '#6D28D9' },
      dark: { background: '#1E1B4B', primary: '#C4B5FD' },
    },
  },
  {
    key: 'thanksgiving',
    matches: (date, region) =>
      region.toUpperCase() === 'US' &&
      dateKey(date) === dateKey(thanksgivingDateUTC(date.getUTCFullYear())),
    themeOverride: {
      light: { background: '#FFF7ED', primary: '#9A3412' },
      dark: { background: '#2B1A11', primary: '#FDBA74' },
    },
  },
];

export function getEventData(date: Date, region: string): SpecialEventData | null {
  const normalizedRegion = region.trim() || 'US';
  const match = REGISTRY.find((event) => event.matches(date, normalizedRegion));
  if (!match) {
    return null;
  }

  return {
    holidayName: match.key,
    prayerSnippet: i18n.t(`holidays.${match.key}.snippet`),
    themeOverride: match.themeOverride,
  };
}
