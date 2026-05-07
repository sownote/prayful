import type { StaticPrayerStepSegment } from '../types';

export function applyUserInsertionToStepText(text: string, userHeart: string): string {
  if (!text.includes('[UI]')) {
    return text;
  }
  const u = userHeart.trim();
  return text.replace(/\[UI\]\s*/g, u ? `${u} ` : '').trimEnd();
}

/**
 * Split step text into body / verse segments using `[VS:Reference (Translation)]` … `[VE]`.
 */
export function parseStepTextIntoSegments(text: string): StaticPrayerStepSegment[] {
  const segments: StaticPrayerStepSegment[] = [];
  let i = 0;
  /** Catalog often places `[VE]. Continuation` — strip the orphaned bridge period from the next body run. */
  let trimLeadingPeriodAfterVerse = false;

  const pushBody = (raw: string) => {
    let t = raw.trimEnd();
    if (trimLeadingPeriodAfterVerse) {
      t = t.replace(/^\s*\.\s*/, '');
      trimLeadingPeriodAfterVerse = false;
    }
    if (t.length > 0) {
      segments.push({ type: 'body', text: t });
    }
  };

  while (i < text.length) {
    const vs = text.indexOf('[VS:', i);
    if (vs === -1) {
      const rest = text.slice(i).trimEnd();
      if (rest.length > 0) {
        pushBody(rest);
      }
      break;
    }

    if (vs > i) {
      const before = text.slice(i, vs).trimEnd();
      if (before.length > 0) {
        pushBody(before);
      }
    }

    const closeBracket = text.indexOf(']', vs);
    if (closeBracket === -1) {
      const rest = text.slice(vs).trimEnd();
      if (rest.length > 0) {
        pushBody(rest);
      }
      break;
    }

    const reference = text.slice(vs + 4, closeBracket).trim();
    const ve = text.indexOf('[VE]', closeBracket);
    if (ve === -1) {
      const rest = text.slice(closeBracket + 1).trimEnd();
      if (rest.length > 0) {
        pushBody(rest);
      }
      break;
    }

    const verseInner = text.slice(closeBracket + 1, ve).trim();
    if (verseInner.length > 0) {
      segments.push({ type: 'verse', reference, text: verseInner });
      trimLeadingPeriodAfterVerse = true;
    }
    i = ve + 4;
  }

  return segments.length > 0 ? segments : [{ type: 'body', text: text.trim() }];
}
