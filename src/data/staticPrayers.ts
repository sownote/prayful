import {
  STATIC_PRAYER_STEP_TITLES,
  type Language,
  type PrayerStepsByLang,
  type PrayerStepsCatalog,
  type StaticPrayerLang,
  type StaticPrayerStepTitle,
} from '../types';
import { PRAYER_STEPS } from './prayerStepsCatalog';

export { STATIC_PRAYER_MOODS } from '../types';

/** Full catalog (single source: `prayerStepsCatalog.ts`). */
export { PRAYER_STEPS };

/** Merge localized step variants over `en` (falls back per step when `es` is missing). */
export function resolvePrayerStepsTable(
  catalog: PrayerStepsCatalog,
  language: Language
): PrayerStepsByLang | null {
  const en = catalog.en;
  if (!en) {
    return null;
  }
  const preferred: StaticPrayerLang = language === 'es' ? 'es' : 'en';
  if (preferred === 'en') {
    return en;
  }
  const loc = catalog[preferred];
  if (!loc) {
    return en;
  }
  const merged: PrayerStepsByLang = { ...en };
  for (const title of STATIC_PRAYER_STEP_TITLES) {
    const variants = loc[title];
    if (variants && variants.length > 0) {
      merged[title] = variants;
    }
  }
  return merged;
}
