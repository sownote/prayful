import type { DailyPrayer, Scripture } from '../types';

/** Verses embedded in a daily prayer (top-level scriptures + static step segments). */
export function collectVersesFromPrayer(p: DailyPrayer): Scripture[] {
  const out: Scripture[] = [];
  for (const s of p.scriptures) {
    if (s.text?.trim() || s.reference?.trim()) {
      out.push({ reference: s.reference?.trim() ?? '', text: s.text.trim() });
    }
  }
  if (p.staticPrayer) {
    for (const step of p.staticPrayer.steps) {
      for (const seg of step.segments) {
        if (seg.type === 'verse') {
          out.push({ reference: seg.reference.trim(), text: seg.text.trim() });
        }
      }
    }
  }
  return out;
}
