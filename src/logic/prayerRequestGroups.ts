/**
 * Canonical storage key for the built-in solo group (not localized — use
 * `getPrayerGroupDisplayLabel` in UI).
 */
export const PERSONAL_PRAYER_GROUP_KEY = 'Personal';
export const PUBLIC_PRAYER_GROUP_KEY = 'Public';

/** Normalize tag/group labels: trim, drop empties, unique, sorted for stable storage. */
export function normalizePrayerGroups(input: string[]): string[] {
  const set = new Set<string>();
  for (const raw of input) {
    const t = raw.trim();
    if (t) {
      set.add(t);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function isPersonalPrayerGroup(name: string): boolean {
  return name.trim().toLowerCase() === PERSONAL_PRAYER_GROUP_KEY.toLowerCase();
}

export function isPublicPrayerGroup(name: string): boolean {
  return name.trim().toLowerCase() === PUBLIC_PRAYER_GROUP_KEY.toLowerCase();
}

/** UI label for a stored group key (localizes Personal). */
export function getPrayerGroupDisplayLabel(
  storageKey: string,
  t: (key: string) => string
): string {
  if (isPersonalPrayerGroup(storageKey)) {
    return t('home.personalGroup');
  }
  if (isPublicPrayerGroup(storageKey)) {
    return t('home.publicGroup');
  }
  return storageKey;
}

/** Catalog / pill order: Personal first (exactly once), then other names A–Z. */
export function sortPrayerGroupCatalogKeys(keys: string[]): string[] {
  const rest = keys
    .filter((k) => !isPersonalPrayerGroup(k) && !isPublicPrayerGroup(k))
    .sort((a, b) => a.localeCompare(b));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const k of rest) {
    const lower = k.toLowerCase();
    if (seen.has(lower)) {
      continue;
    }
    seen.add(lower);
    out.push(k);
  }
  return [PERSONAL_PRAYER_GROUP_KEY, PUBLIC_PRAYER_GROUP_KEY, ...out];
}

/** Ensures the Personal group exists exactly once (canonical casing). */
export function ensurePersonalGroupInCatalog(catalog: string[]): string[] {
  return sortPrayerGroupCatalogKeys(catalog);
}
