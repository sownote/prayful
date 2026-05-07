import { PRAYER_STEPS, resolvePrayerStepsTable } from '../data/staticPrayers';
import { applyUserInsertionToStepText, parseStepTextIntoSegments } from '../logic/prayerParse';
import {
  PRAYER_CLOSING_PHRASES,
  PRAYER_RECIPES,
  PRAYER_STEP_HEADING_ALTERNATES,
  type DailyPrayerStaticPayload,
  type Language,
  type PrayerRecipeKey,
  type PrayerType,
  type SituationCategory,
  type StaticPrayerCatalogVariant,
  type StaticPrayerStepCard,
  type StaticPrayerStepTitle,
} from '../types';

export const PRAYER_ENGINE_CATALOG_TEMPLATE_ID = 'prayer-steps';

export type GenerateDynamicPrayerOptions = {
  /** Returns values in [0, 1). Defaults to `Math.random`. */
  random?: () => number;
  /** Replaced for `[UI]` markers in step text. */
  userHeart?: string;
};

function matchesMood(variant: StaticPrayerCatalogVariant, moodKey: string): boolean {
  return variant.moods.some((m) => {
    const k = m.trim().toLowerCase();
    if (k === 'general') {
      return true;
    }
    return k === moodKey;
  });
}

function matchesRecipe(variant: StaticPrayerCatalogVariant, recipeKey: PrayerRecipeKey): boolean {
  const tags = variant.situations;
  if (!tags?.length) {
    return true;
  }
  if (recipeKey === 'INTIMACY') {
    return false;
  }
  return tags.includes(recipeKey as SituationCategory);
}

function pickRandom<T>(items: readonly T[], random: () => number): T | undefined {
  if (items.length === 0) {
    return undefined;
  }
  return items[Math.floor(random() * items.length)]!;
}

const CLOSING_LANG_KEY: Record<Language, 'en' | 'es'> = {
  en: 'en',
  es: 'es',
  fr: 'en',
};

/**
 * Honor step catalog copy ends with "Amen." — swap for a varied closing while keeping the rest intact.
 */
export function withHonorClosingPhrase(
  stepTitle: StaticPrayerStepTitle,
  raw: string,
  lang: Language,
  random: () => number
): string {
  if (stepTitle !== 'The Honor') {
    return raw;
  }
  const pool = PRAYER_CLOSING_PHRASES[CLOSING_LANG_KEY[lang] ?? 'en'];
  const closing = pickRandom(pool, random) ?? 'Amen.';
  const trimmed = raw.replace(/\s*Amen\.?\s*$/i, '').trimEnd();
  return trimmed.length > 0 ? `${trimmed} ${closing}` : closing;
}

/**
 * Assembles a prayer from `PRAYER_STEPS` using `PRAYER_RECIPES[recipeKey]`.
 * For each step: prefer variants matching mood + situation recipe; else mood only; then random.
 */
export function generateDynamicPrayer(
  mood: string,
  recipeKey: PrayerRecipeKey,
  lang: Language,
  options?: GenerateDynamicPrayerOptions
): { content: string; staticPrayer: DailyPrayerStaticPayload } | null {
  const moodKey = mood.trim().toLowerCase();
  if (!moodKey) {
    return null;
  }

  const table = resolvePrayerStepsTable(PRAYER_STEPS, lang);
  if (!table) {
    return null;
  }

  const stepSequence = PRAYER_RECIPES[recipeKey];
  const random = options?.random ?? Math.random;
  const userHeart = options?.userHeart ?? '';
  const steps: StaticPrayerStepCard[] = [];

  for (const title of stepSequence) {
    const pool = table[title];
    if (!pool?.length) {
      return null;
    }

    const moodMatches = pool.filter((v) => matchesMood(v, moodKey));
    const strict = moodMatches.filter((v) => matchesRecipe(v, recipeKey));
    const pickFrom = strict.length > 0 ? strict : moodMatches;
    const variant = pickRandom(pickFrom, random);
    if (!variant) {
      return null;
    }

    const raw = withHonorClosingPhrase(
      title,
      applyUserInsertionToStepText(variant.text, userHeart),
      lang,
      random
    );
    const headingAlts = PRAYER_STEP_HEADING_ALTERNATES[title];
    const heading =
      headingAlts?.length && headingAlts.length > 0 ? pickRandom(headingAlts, random) : undefined;
    steps.push({
      name: title,
      ...(heading ? { heading } : {}),
      segments: parseStepTextIntoSegments(raw),
    });
  }

  const prayerType: PrayerType = recipeKey === 'INTIMACY' ? 'INTIMACY' : 'SITUATION';
  const category: SituationCategory | undefined =
    recipeKey === 'INTIMACY' ? undefined : (recipeKey as SituationCategory);

  const content = steps
    .map((s) =>
      s.segments
        .map((seg) => seg.text)
        .join(' ')
        .trim()
    )
    .filter(Boolean)
    .join('\n\n');

  return {
    content,
    staticPrayer: {
      templateId: PRAYER_ENGINE_CATALOG_TEMPLATE_ID,
      lang: lang === 'es' ? 'es' : 'en',
      type: prayerType,
      category,
      steps,
    },
  };
}
