import { PERSONAL_PRAYER_GROUP_KEY } from '../logic/prayerRequestGroups';

/** Legacy URL segment for old “ungrouped” routes; decodes to the Personal group. */
export const PRAYER_GROUP_SLUG_NONE = '__none__';

export function encodePrayerGroupSlug(groupKey: string): string {
  return groupKey === '' ? PRAYER_GROUP_SLUG_NONE : encodeURIComponent(groupKey);
}

export function decodePrayerGroupSlug(raw: string): string {
  if (raw === PRAYER_GROUP_SLUG_NONE) {
    return PERSONAL_PRAYER_GROUP_KEY;
  }
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
