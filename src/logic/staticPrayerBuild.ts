import type { DailyPrayerStaticPayload, Language, PrayerRecipeKey } from '../types';
import { applyUserInsertionToStepText, parseStepTextIntoSegments } from './prayerParse';
import { generateDynamicPrayer, PRAYER_ENGINE_CATALOG_TEMPLATE_ID } from '../utils/prayerEngine';

export { applyUserInsertionToStepText, parseStepTextIntoSegments } from './prayerParse';

export const STATIC_CATALOG_TEMPLATE_ID = PRAYER_ENGINE_CATALOG_TEMPLATE_ID;

export type MaterializeStaticPrayerOptions = {
  random?: () => number;
};

/**
 * @deprecated Prefer `generateDynamicPrayer` with an explicit `PrayerRecipeKey`.
 * Defaults to INTIMACY (full Lord’s Prayer recipe).
 */
export function materializeStaticPrayer(
  feelingLabel: string,
  userHeart: string,
  language: Language,
  recipeKey: PrayerRecipeKey = 'INTIMACY',
  options?: MaterializeStaticPrayerOptions
): { content: string; staticPrayer: DailyPrayerStaticPayload } | null {
  return generateDynamicPrayer(feelingLabel, recipeKey, language, {
    ...options,
    userHeart,
  });
}
