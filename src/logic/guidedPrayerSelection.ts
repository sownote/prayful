import { GUIDED_PRAYER_NEED_TAGS } from '../constants/guidedPrayerNeedTags';
import type { OnboardingIntentionId } from './onboardingPrayerPreview';

/** Derive onboarding intention from selected tag ids (preset + custom words). */
export function intentionFromNeedTagSelection(selectedIds: string[]): OnboardingIntentionId {
  const firstPresetId = selectedIds.find((id) =>
    GUIDED_PRAYER_NEED_TAGS.some((t) => t.id === id)
  );
  const firstTagId = firstPresetId ?? selectedIds[0];
  const mapped = firstTagId
    ? GUIDED_PRAYER_NEED_TAGS.find((tag) => tag.id === firstTagId)?.intention
    : undefined;
  return mapped ?? (selectedIds.length > 0 ? 'trouble' : 'dailyRhythm');
}

/** Human-readable heart line from tag selection for prayer generation. */
export function heartLineFromNeedTags(selectedIds: string[]): string {
  const labels: string[] = [];
  for (const id of selectedIds) {
    const preset = GUIDED_PRAYER_NEED_TAGS.find((t) => t.id === id);
    labels.push(preset ? preset.label : id);
  }
  return labels.join(', ');
}
