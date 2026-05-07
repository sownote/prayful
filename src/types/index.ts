export type Language = 'en' | 'es' | 'fr';

export type PrayerType = 'INTIMACY' | 'SITUATION';

export type SituationCategory =
  | 'THANKSGIVING'
  | 'CONFESSION'
  | 'TROUBLE'
  | 'INTERCESSION'
  | 'SURRENDER'
  | 'SUFFERING'
  | 'GUIDANCE'
  | 'GROWTH'
  | 'PETITION'
  | 'COMFORT';

export type PrayerRecipeKey = SituationCategory | 'INTIMACY';

export interface PrayerModeSettings {
  isEnabled: boolean;
  startTime: string;
  endTime: string;
}

export interface UserProfile {
  id: string;
  /** Stable auth provider user id once account is connected. */
  authUserId?: string;
  email?: string;
  displayName: string;
  fontSize: number;
  language: Language;
  region: string;
  isPremium: boolean;
  themeSeed: string;
  /** Swap background and accent colors for glare or low-light comfort. */
  themeInvertColors?: boolean;
  /** When false, the theme shortcut is hidden from Home (change theme from Settings). Default: shown. */
  showThemePickerOnHome?: boolean;
  prayerModeSettings: PrayerModeSettings;
  lastPrayedAt?: string;
  lastMoodIndex?: number;
  lastCustomMood?: string;
  /** Tracks the last situational context used */
  lastSituation?: SituationCategory;
  /**
   * Set during onboarding so the first builder prayer matches the user's stated intention.
   * Cleared after the first daily prayer is generated.
   */
  onboardingFirstRecipeKey?: PrayerRecipeKey;
}

/** * Expanded titles to include Situational steps.
 * In a "Recipe" system, we pull a subset of these based on the category.
 */
export const STATIC_PRAYER_STEP_TITLES = [
  // Intimacy (Lord's Prayer)
  'The Focus',
  'The Presence',
  'The Purpose',
  'The Needs',
  'The Release',
  'The Shield',
  'The Honor',
  // Situational
  'The Gratitude',
  'The Evidence',
  'The Dedication',
  'The Acknowledgment',
  'The Repentance',
  'The Restoration',
  'The Question',
  'The Listening',
  'The Cry',
  'The Trust',
] as const;

export type StaticPrayerStepTitle = (typeof STATIC_PRAYER_STEP_TITLES)[number];

/** Canonical mood labels for catalog variants (strip, Other field, or recipe filters). */
export const STATIC_PRAYER_MOODS = {
  Happy: 'Happy',
  Joyful: 'Joyful',
  Content: 'Content',
  Peaceful: 'Peaceful',
  Blessed: 'Blessed',
  Sad: 'Sad',
  Confused: 'Confused',
  Anxious: 'Anxious',
  Angry: 'Angry',
  Tired: 'Tired',
  Awful: 'Awful',
  Hopeless: 'Hopeless',
  Mad: 'Mad',
  Grateful: 'Grateful',
  Lonely: 'Lonely',
  General: 'General',
  Heavy: 'Heavy',
  Hurting: 'Hurting',
  Frustrated: 'Frustrated',
} as const;

/** Step order per intimacy mode or situational category. */
export const PRAYER_RECIPES: Record<PrayerRecipeKey, readonly StaticPrayerStepTitle[]> = {
  INTIMACY: [
    'The Focus',
    'The Presence',
    'The Purpose',
    'The Needs',
    'The Release',
    'The Shield',
    'The Honor',
  ],
  THANKSGIVING: ['The Focus', 'The Gratitude', 'The Evidence', 'The Dedication', 'The Honor'],
  CONFESSION: ['The Focus', 'The Acknowledgment', 'The Repentance', 'The Restoration', 'The Honor'],
  GUIDANCE: ['The Focus', 'The Question', 'The Listening', 'The Trust', 'The Honor'],
  TROUBLE: ['The Focus', 'The Cry', 'The Needs', 'The Trust', 'The Honor'],
  INTERCESSION: ['The Focus', 'The Needs', 'The Cry', 'The Trust', 'The Honor'],
  SURRENDER: ['The Focus', 'The Release', 'The Dedication', 'The Trust', 'The Honor'],
  SUFFERING: ['The Focus', 'The Cry', 'The Listening', 'The Trust', 'The Honor'],
  GROWTH: ['The Focus', 'The Purpose', 'The Listening', 'The Dedication', 'The Honor'],
  PETITION: ['The Focus', 'The Needs', 'The Trust', 'The Honor'],
  COMFORT: ['The Focus', 'The Listening', 'The Trust', 'The Honor'],
};

/**
 * Human-facing step labels (one picked at generation time per step).
 * Keys omitted fall back to the canonical step name in the UI.
 */
export const PRAYER_STEP_HEADING_ALTERNATES: Partial<
  Record<StaticPrayerStepTitle, readonly string[]>
> = {
  'The Focus': [
    'Focus on Him',
    'Honor Him',
    'Think about Him',
    'Set your heart on Christ',
    'Look to the Lord',
  ],
  'The Presence': [
    'His presence',
    'Draw near',
    'Make room for Him',
    'Welcome His reign',
    'Rest in nearness',
  ],
  'The Purpose': [
    'His purpose',
    'Align with Him',
    'Trust His will',
    'Walk in His plan',
  ],
  'The Needs': [
    'Bring your needs',
    'Ask boldly',
    'Lean on His provision',
    'Pour out your heart',
  ],
  'The Release': [
    'Let it go',
    'Release to Him',
    'Forgive and be free',
    'Hand it over',
  ],
  'The Shield': [
    'Under His protection',
    'His covering',
    'Stand in His strength',
    'Hide in Him',
  ],
  'The Honor': [
    'The amen',
    'His alone',
    'All glory to Him',
    'Crown Him',
  ],
  'The Gratitude': [
    'Give thanks',
    'Name His goodness',
    'Thanksgiving',
    'Count His gifts',
  ],
  'The Evidence': [
    'Remember what He did',
    'Mark His faithfulness',
    'See His hand',
  ],
  'The Dedication': [
    'Offer yourself',
    'Lay it down',
    'Your life as worship',
  ],
  'The Acknowledgment': [
    'Tell the truth',
    'Come clean',
    'Agree with God',
  ],
  'The Repentance': [
    'Turn back',
    'Seek mercy',
    'Change direction',
  ],
  'The Restoration': [
    'Be made whole',
    'Joy returned',
    'Walk in freedom',
  ],
  'The Question': [
    'Seek wisdom',
    'Ask for clarity',
    'Wait for direction',
  ],
  'The Listening': [
    'Be still',
    'Listen for His voice',
    'Quiet before Him',
  ],
  'The Cry': [
    'Pour it out',
    'Honest prayer',
    'From the depths',
  ],
  'The Trust': [
    'Trust Him',
    'Lean not on yourself',
    'Anchor in Him',
  ],
};

/**
 * Replaces a trailing "Amen" on the Honor / closing step with one of these lines.
 * Keys match catalog / engine languages (`fr` falls back to English in the engine).
 */
export const PRAYER_CLOSING_PHRASES: Record<'en' | 'es', readonly string[]> = {
  en: [
    'Amen.',
    "In Jesus' mighty name, Amen.",
    'In Christ’s name, Amen.',
    'In the mighty name of Jesus, Amen.',
    'To You be the glory forever, Amen.',
    'Lord, hear our prayer, Amen.',
    'By Your grace and for Your glory, Amen.',
    'We pray in the name of Jesus, Amen.',
  ],
  es: [
    'Amén.',
    'En el poderoso nombre de Jesús, amén.',
    'En el nombre de Cristo, amén.',
    'A Ti sea la gloria por siempre, amén.',
    'Señor, escucha nuestra oración, amén.',
    'Por Tu gracia y para Tu gloria, amén.',
    'Oramos en el nombre de Jesús, amén.',
  ],
};

export interface StaticPrayerCatalogVariant {
  /** Filter by feeling (e.g., 'Happy') */
  moods: readonly string[];
  /** Optional filter for specific situations (e.g., 'THANKSGIVING') */
  situations?: readonly SituationCategory[];
  text: string;
}

/** * Per-language buckets:
 * Using a Record of arrays allows us to store hundreds of variants per step title.
 */
export type PrayerStepsByLang = Record<
  StaticPrayerStepTitle,
  readonly StaticPrayerCatalogVariant[]
>;

export type PrayerStepsCatalog = Partial<Record<Language, PrayerStepsByLang>>;

/** Partial fixture catalog (tests / authoring samples); merge with full `PRAYER_STEPS` at runtime if needed. */
export type PartialPrayerStepsCatalog = Partial<
  Record<Language, Partial<Record<StaticPrayerStepTitle, readonly StaticPrayerCatalogVariant[]>>>
>;

/** Stored on `DailyPrayer` when built from the static catalog. */
export interface DailyPrayerStaticPayload {
  templateId: string;
  lang: string;
  type: PrayerType;
  category?: SituationCategory;
  steps: StaticPrayerStepCard[];
}

export interface DailyPrayer {
  id: string;
  date: string;
  feeling: string;
  /** The situation chosen by the user (if any). */
  situation?: SituationCategory;
  content: string;
  scriptures: Scripture[];
  isSaved: boolean;
  /** Structured Lord’s Prayer + focus when not using `staticPrayer`. */
  liturgy?: PrayerLiturgyPetition[];
  staticPrayer?: DailyPrayerStaticPayload;
}

export interface Scripture {
  reference: string;
  text: string;
}

/** One of four liturgical petitions: scripture lines plus optional personal focus. */
export interface PrayerLiturgyPetition {
  scriptureLines: string[];
  /** Distinct from scripture—user’s heart in sans body, full ink. */
  focusLine?: string;
}

/** Catalog definition (authoring-time). */
export type StaticPrayerLang = 'en' | 'es';

/** Parsed segment for rendering (`[VS:…]…[VE]` → verse). */
export type StaticPrayerStepSegment =
  | { type: 'body'; text: string }
  | { type: 'verse'; reference: string; text: string };

export interface StaticPrayerStepCard {
  name: string;
  /** Picked from `PRAYER_STEP_HEADING_ALTERNATES[name]` when present; else UI uses `name`. */
  heading?: string;
  segments: StaticPrayerStepSegment[];
}

/** Permissions for someone listed under a prayer group (local-only). */
export interface GroupMemberPermissions {
  /** May edit prayer requests for this group when that workflow exists. */
  canEditPrayerRequests: boolean;
  /** May add or remove people and change permissions for this group. */
  canManageMembers: boolean;
}

/** A person associated with a prayer group (separate from prayer request rows). */
export interface GroupMember {
  id: string;
  /** Normalized like `PrayerListItem` tag names (trimmed). */
  groupKey: string;
  /** Email to invite; must match the account email when server-side invites exist. */
  email: string;
  permissions: GroupMemberPermissions;
  createdAt: string;
}

export interface PrayerListItem {
  id: string;
  targetName: string;
  requestDetails: string;
  /** Tags / groups (always includes built-in `Personal` for solo requests; e.g. Church, Family). */
  groups?: string[];
  isPublic: boolean;
  isAnswered: boolean;
  /** Soft-delete; hidden from lists but kept in storage until purge. */
  isDeleted?: boolean;
  /** Optional note when marked answered (praise report). */
  praiseReportText?: string;
  createdAt: string;
  /** Local owner id for permission-gated actions like posting request updates. */
  createdByUserId?: string;
  /** Optional latest progress note shared by the request owner. */
  requestUpdateText?: string;
  /** ISO datetime of latest request update. */
  requestUpdateAt?: string;
  /** Append-only updates for timeline history (newest can still mirror into requestUpdateText/At). */
  requestUpdates?: PrayerRequestUpdateEntry[];
  /** Schedule a one-shot local notification at this moment (user-chosen). */
  prayerReminderEnabled?: boolean;
  /** ISO datetime when the reminder notification should fire. */
  prayerReminderAt?: string | null;
  /** Expo scheduled notification id; cancel before reschedule or delete. */
  prayerReminderNotificationId?: string | null;
  /**
   * User wants push-style updates for this request when cloud sync exists.
   * Not wired to a server yet.
   */
  prayerRealtimeUpdatesEnabled?: boolean;
}

export interface PrayerRequestUpdateEntry {
  id: string;
  text: string;
  createdAt: string;
}

export interface PraiseReport {
  id: string;
  prayerItemId: string;
  updateText: string;
  wasSharedGlobally: boolean;
}
