function getDateKey(date: Date) {
  return date.toISOString().split('T')[0];
}

function thanksgivingDateUTC(year: number) {
  const novemberFirst = new Date(Date.UTC(year, 10, 1));
  const dayOfWeek = novemberFirst.getUTCDay();
  const firstThursdayOffset = (4 - dayOfWeek + 7) % 7;
  const fourthThursdayDay = 1 + firstThursdayOffset + 21;
  return new Date(Date.UTC(year, 10, fourthThursdayDay));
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

export function isSpecialDate(date: Date) {
  const year = date.getUTCFullYear();
  const currentKey = getDateKey(date);
  const easterKey = getDateKey(easterDateUTC(year));
  const christmasKey = getDateKey(new Date(Date.UTC(year, 11, 25)));

  return currentKey === easterKey || currentKey === christmasKey;
}

export function getSeedForDate(date: Date) {
  if (isSpecialDate(date)) {
    return `holiday-${getDateKey(date)}`;
  }

  return getDateKey(date);
}

type NationalHolidayRule = {
  region: string;
  prayerKey: string;
  matches: (date: Date) => boolean;
};

const NATIONAL_HOLIDAY_REGISTRY: NationalHolidayRule[] = [
  {
    region: 'US',
    prayerKey: 'prayers.national_thanks_us',
    matches: (date) => date.getUTCMonth() === 6 && date.getUTCDate() === 4,
  },
  {
    region: 'US',
    prayerKey: 'prayers.national_thanksgiving_us',
    matches: (date) => getDateKey(date) === getDateKey(thanksgivingDateUTC(date.getUTCFullYear())),
  },
];

export function getNationalPrayerKey(date: Date, region: string) {
  const normalizedRegion = region.trim().toUpperCase();
  const match = NATIONAL_HOLIDAY_REGISTRY.find(
    (rule) => rule.region === normalizedRegion && rule.matches(date)
  );

  return match?.prayerKey;
}
