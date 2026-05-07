import i18n from '../i18n';
import type { PrayerLiturgyPetition } from '../types';
import { getNationalPrayerKey } from '../utils/seedUtils';

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function readLines(key: string): string[] {
  const raw = i18n.t(key, { returnObjects: true });
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter((item): item is string => typeof item === 'string' && item.length > 0);
}

function pickLine(lines: string[], seed: number, salt: number, fallback: string): string {
  if (lines.length === 0) {
    return fallback;
  }
  return lines[(seed + salt) % lines.length];
}

export function liturgyToPlainText(liturgy: PrayerLiturgyPetition[]): string {
  const parts: string[] = [];
  for (const p of liturgy) {
    parts.push(...p.scriptureLines);
    if (p.focusLine?.trim()) {
      parts.push(p.focusLine.trim());
    }
  }
  return parts.join(' ');
}

export function buildDailyPrayerLiturgy(
  personalSnippet?: string,
  variantSeed?: string
): PrayerLiturgyPetition[] {
  const seed = hashSeed(variantSeed ?? personalSnippet ?? 'daily');
  const openings = readLines('lordsPrayer.openings');
  const kingdoms = readLines('lordsPrayer.kingdoms');
  const provisions = readLines('lordsPrayer.provisions');
  const forgivenesses = readLines('lordsPrayer.forgivenesses');
  const protections = readLines('lordsPrayer.protections');

  const opening = pickLine(openings, seed, 11, 'Our Father in heaven, hallowed be your name.');
  const kingdom = pickLine(
    kingdoms,
    seed,
    17,
    'Your kingdom come, your will be done, on earth as it is in heaven.'
  );
  const provision = pickLine(provisions, seed, 29, 'Give us today our daily bread.');
  const forgiveness = pickLine(
    forgivenesses,
    seed,
    41,
    'Forgive us our debts, as we also have forgiven our debtors.'
  );
  const protection = pickLine(
    protections,
    seed,
    53,
    'And lead us not into temptation, but deliver us from evil.'
  );

  const focus = personalSnippet?.trim() || undefined;

  return [
    { scriptureLines: [opening] },
    { scriptureLines: [kingdom], focusLine: focus },
    { scriptureLines: [provision, forgiveness] },
    { scriptureLines: [protection] },
  ];
}

export function buildDailyPrayerText(personalSnippet?: string, variantSeed?: string) {
  return liturgyToPlainText(buildDailyPrayerLiturgy(personalSnippet, variantSeed));
}

export function buildDailyPrayerTextForDate(date: Date, region: string) {
  const nationalPrayerKey = getNationalPrayerKey(date, region);
  const nationalSnippet = nationalPrayerKey ? i18n.t(nationalPrayerKey) : undefined;
  const dateSeed = date.toISOString().split('T')[0];
  return buildDailyPrayerText(nationalSnippet, `${dateSeed}-${region}`);
}
