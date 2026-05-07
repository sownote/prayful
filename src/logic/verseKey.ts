import type { Scripture } from '../types';

/** Stable id for deduping / hiding verses from the saved list. */
export function verseKeyForScripture(v: Pick<Scripture, 'reference' | 'text'>): string {
  return `${v.reference.trim()}|${v.text.trim()}`;
}
