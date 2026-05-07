import { generateDynamicPrayer } from '../utils/prayerEngine';
import {
  PRAYER_RECIPES,
  type DailyPrayerStaticPayload,
  type Language,
  type PrayerRecipeKey,
  type StaticPrayerStepCard,
  type StaticPrayerStepTitle,
} from '../types';

export type OnboardingIntentionId = 'clarity' | 'peace' | 'dailyRhythm' | 'trouble';

export const ONBOARDING_INTENTIONS: readonly {
  id: OnboardingIntentionId;
  label: string;
  subtitle: string;
}[] = [
  { id: 'clarity', label: 'Clarity', subtitle: 'Light for the next right step' },
  { id: 'peace', label: 'Peace', subtitle: 'Stillness when the noise is loud' },
  { id: 'trouble', label: 'Times of trouble', subtitle: 'Honest words when the weight is real' },
] as const;

export function intentionToRecipe(id: OnboardingIntentionId): PrayerRecipeKey {
  switch (id) {
    case 'clarity':
      return 'GUIDANCE';
    case 'peace':
      return 'COMFORT';
    case 'dailyRhythm':
      return 'INTIMACY';
    case 'trouble':
      return 'TROUBLE';
    default:
      return 'INTIMACY';
  }
}

const MIDDLE_PREF: readonly StaticPrayerStepTitle[] = [
  'The Needs',
  'The Cry',
  'The Listening',
  'The Purpose',
  'The Release',
  'The Trust',
];

function pickMiddleTitle(sequence: readonly StaticPrayerStepTitle[]): StaticPrayerStepTitle {
  for (const title of MIDDLE_PREF) {
    if (sequence.includes(title)) {
      return title;
    }
  }
  if (sequence.length >= 3) {
    return sequence[Math.floor(sequence.length / 2)]!;
  }
  return sequence[0]!;
}

function pickThreeStepTitles(recipeKey: PrayerRecipeKey): StaticPrayerStepTitle[] {
  const sequence = PRAYER_RECIPES[recipeKey];
  const focus: StaticPrayerStepTitle = 'The Focus';
  const honor: StaticPrayerStepTitle = 'The Honor';
  const middle = pickMiddleTitle(sequence);
  return [focus, middle, honor];
}

/**
 * Three-step condensed prayer (Focus → need-shaped middle → Honor) for onboarding preview.
 */
export function buildOnboardingThreeStepPreview(
  moodLabel: string,
  intention: OnboardingIntentionId,
  language: Language,
  randomSeed = 0.424242
): DailyPrayerStaticPayload | null {
  const recipeKey = intentionToRecipe(intention);
  const random = () => {
    randomSeed = (randomSeed * 9301 + 49297) % 233280;
    return randomSeed / 233280;
  };

  const built = generateDynamicPrayer(moodLabel.trim() || 'General', recipeKey, language, {
    random,
    userHeart: '',
  });
  if (!built) {
    return null;
  }

  const wanted = pickThreeStepTitles(recipeKey);
  const byTitle = new Map(built.staticPrayer.steps.map((s) => [s.name, s]));
  const ordered: StaticPrayerStepCard[] = [];
  for (const title of wanted) {
    const step = byTitle.get(title);
    if (step) {
      ordered.push(step);
    }
  }
  if (ordered.length === 0) {
    return null;
  }

  return {
    ...built.staticPrayer,
    steps: ordered,
  };
}
