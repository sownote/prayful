import type { OnboardingIntentionId } from '../logic/onboardingPrayerPreview';

/** Preset tags for guided flows (daily builder, onboarding, future guided prayers). */
export const GUIDED_PRAYER_NEED_TAGS: readonly {
  id: string;
  label: string;
  intention: OnboardingIntentionId;
}[] = [
  { id: 'clarity', label: 'Clarity', intention: 'clarity' },
  { id: 'peace', label: 'Peace', intention: 'peace' },
  { id: 'family', label: 'Family', intention: 'trouble' },
  { id: 'health', label: 'Health', intention: 'trouble' },
  { id: 'work', label: 'Work', intention: 'clarity' },
  { id: 'anxiety', label: 'Anxiety', intention: 'peace' },
  { id: 'provision', label: 'Provision', intention: 'trouble' },
  { id: 'healing', label: 'Healing', intention: 'trouble' },
  { id: 'wisdom', label: 'Wisdom', intention: 'clarity' },
  { id: 'hope', label: 'Hope', intention: 'peace' },
  { id: 'sleep', label: 'Sleep', intention: 'peace' },
  { id: 'patience', label: 'Patience', intention: 'dailyRhythm' },
  { id: 'focus', label: 'Focus', intention: 'clarity' },
];
