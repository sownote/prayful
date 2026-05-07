import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { signOutSupabaseAuth } from '../auth/supabaseSession';
import { fetchRemotePrayerList } from '../data/remote/prayerRemote';
import { syncI18nLanguage } from '../i18n';
import { collectVersesFromPrayer } from '../logic/collectVersesFromPrayer';
import { verseKeyForScripture } from '../logic/verseKey';
import {
  rescheduleDailyPrayerReminder,
  type DailyPrayerReminderRescheduleResult,
} from '../logic/prayerReminderNotifications';
import {
  ensurePersonalGroupInCatalog,
  isPersonalPrayerGroup,
  normalizePrayerGroups,
  PERSONAL_PRAYER_GROUP_KEY,
  sortPrayerGroupCatalogKeys,
} from '../logic/prayerRequestGroups';
import { getEventData, type SpecialEventData } from '../logic/specialEvents';
import { PALETTE_DAY_COUNT } from '../theme/palette';
import type {
  DailyPrayer,
  GroupMember,
  GroupMemberPermissions,
  PrayerListItem,
  Scripture,
  UserProfile,
} from '../types';

const DEFAULT_PRAYER_GROUP_CATALOG: string[] = [PERSONAL_PRAYER_GROUP_KEY];
const DEFAULT_USER_PROFILE: UserProfile = {
  id: 'local-user',
  displayName: 'Friend',
  fontSize: 18,
  language: 'en',
  region: 'US',
  isPremium: false,
  themeSeed: new Date().toISOString().split('T')[0],
  themeInvertColors: false,
  prayerModeSettings: {
    isEnabled: false,
    startTime: '22:00',
    endTime: '06:00',
  },
};

function migratePrayerListItemDefaults(raw: unknown): PrayerListItem {
  const p = raw as Record<string, unknown>;
  let prayerReminderAt: string | null =
    typeof p.prayerReminderAt === 'string' ? p.prayerReminderAt : null;
  if (
    !prayerReminderAt &&
    p.prayerReminderEnabled &&
    typeof p.prayerReminderEventAt === 'string'
  ) {
    const ev = new Date(p.prayerReminderEventAt as string);
    if (!Number.isNaN(ev.getTime())) {
      const off =
        typeof p.prayerReminderOffsetMinutes === 'number'
          ? (p.prayerReminderOffsetMinutes as number)
          : 15;
      prayerReminderAt = new Date(ev.getTime() - off * 60 * 1000).toISOString();
    }
  }
  return {
    ...(raw as PrayerListItem),
    prayerReminderEnabled: Boolean(p.prayerReminderEnabled),
    prayerReminderAt,
    prayerReminderNotificationId:
      typeof p.prayerReminderNotificationId === 'string'
        ? p.prayerReminderNotificationId
        : null,
    prayerRealtimeUpdatesEnabled: Boolean(p.prayerRealtimeUpdatesEnabled),
  } as PrayerListItem;
}

type DebugStateSlice = {
  userProfile: UserProfile;
  hasCompletedOnboarding: boolean;
  authDeferred: boolean;
  isAuthenticated: boolean;
  authSessionToken: string | null;
  authRefreshToken: string | null;
  lastPrayerGeneratedAt: string | null;
  activeSpecialEvent: SpecialEventData | null;
  dailyPrayers: DailyPrayer[];
  prayerList: PrayerListItem[];
};

function createDefaultState(): DebugStateSlice {
  const now = new Date();
  const dateSeed = now.toISOString().split('T')[0];
  const eventData = getEventData(now, DEFAULT_USER_PROFILE.region);
  const profile: UserProfile = {
    ...DEFAULT_USER_PROFILE,
    themeSeed: eventData ? `holiday-${eventData.holidayName}-${dateSeed}` : dateSeed,
  };

  return {
    userProfile: profile,
    hasCompletedOnboarding: false,
    authDeferred: false,
    isAuthenticated: false,
    authSessionToken: null,
    authRefreshToken: null,
    lastPrayerGeneratedAt: null,
    activeSpecialEvent: eventData,
    dailyPrayers: [],
    prayerList: [],
  };
}

type AppState = {
  _hasHydrated: boolean;
  /** When set (1…PALETTE_DAY_COUNT), force that palette row for theme preview. */
  debugPaletteIndex: number | null;
  /** One-shot UI after generating prayer from builder (not persisted). */
  prayerRevealInverted: boolean;
  /** After user taps Finished on `/prayer`; skip ray overlay when reopening this prayer from home. */
  completedPrayerSessionPrayerId: string | null;
  userProfile: UserProfile;
  hasCompletedOnboarding: boolean;
  authDeferred: boolean;
  isAuthenticated: boolean;
  authSessionToken: string | null;
  authRefreshToken: string | null;
  lastPrayerGeneratedAt: string | null;
  activeSpecialEvent: SpecialEventData | null;
  dailyPrayers: DailyPrayer[];
  prayerList: PrayerListItem[];
  dailyPrayerReminderEnabled: boolean;
  dailyPrayerReminderHour: number;
  dailyPrayerReminderMinute: number;
  dailyPrayerReminderNotificationId: string | null;
  /** Preference for future app-blocking during prayer (not yet implemented). */
  pauseDistractingAppsDuringPrayer: boolean;
  /**
   * After user backgrounds the app while daily reminder is on, hide reminder UI from home until they toggle reminder again.
   * Settings always shows the panel.
   */
  dailyReminderHidePanelOnHomeAfterExit: boolean;
  /** Distinct group names for prayer requests (picker + user-added). */
  prayerGroupsCatalog: string[];
  /**
   * Verse keys (`reference|text`) the user removed from the Saved verses list
   * without unsaving the whole prayer.
   */
  hiddenSavedVerseKeys: string[];
  /** Verses pinned from the prayer screen (Saved verses); local-only. */
  standalonePinnedVerses: Scripture[];
  /** People added to prayer groups with optional permissions (local). */
  groupMembers: GroupMember[];
  setHasHydrated: (value: boolean) => void;
  setPrayerRevealInverted: (value: boolean) => void;
  setCompletedPrayerSessionPrayerId: (prayerId: string | null) => void;
  setUserProfile: (next: UserProfile) => void;
  updateUserProfile: (updates: Partial<UserProfile>) => void;
  completeOnboarding: () => void;
  setAuthDeferred: (value: boolean) => void;
  setAuthenticatedUser: (input: {
    authUserId: string;
    email: string;
    displayName: string;
    sessionToken: string;
    refreshToken?: string | null;
  }) => void;
  signOutUser: () => void;
  hydratePrayerDataFromRemote: () => Promise<void>;
  setLastPrayerGenerated: (dateString: string) => void;
  resetOnboarding: () => void;
  resetDailyPrayer: () => void;
  debugFullReset: () => Promise<void>;
  refreshDailySeed: () => void;
  setDailyPrayers: (prayers: DailyPrayer[]) => void;
  upsertDailyPrayer: (prayer: DailyPrayer) => void;
  togglePrayerSaved: (prayerId: string, isSaved: boolean) => void;
  setPrayerList: (items: PrayerListItem[]) => void;
  upsertPrayerListItem: (item: PrayerListItem) => void;
  deletePrayerListItem: (id: string) => void;
  cycleDebugPalette: () => void;
  setDebugPaletteIndex: (index: number | null) => void;
  setDailyPrayerReminderEnabled: (enabled: boolean) => Promise<DailyPrayerReminderRescheduleResult>;
  setDailyPrayerReminderTime: (hour: number, minute: number) => Promise<DailyPrayerReminderRescheduleResult>;
  setPauseDistractingAppsDuringPrayer: (enabled: boolean) => void;
  noteDailyReminderAppBackgrounded: () => void;
  registerPrayerGroup: (name: string) => void;
  hideVerseFromSavedList: (verseKey: string) => void;
  pinVerseToSavedList: (verse: Scripture) => void;
  addGroupMember: (input: {
    groupKey: string;
    email: string;
    permissions: GroupMemberPermissions;
  }) => void;
  updateGroupMember: (
    id: string,
    updates: Partial<Pick<GroupMember, 'email' | 'permissions'>>
  ) => void;
  removeGroupMember: (id: string) => void;
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      _hasHydrated: false,
      debugPaletteIndex: null,
      prayerRevealInverted: false,
      completedPrayerSessionPrayerId: null,
      dailyPrayerReminderEnabled: false,
      dailyPrayerReminderHour: 8,
      dailyPrayerReminderMinute: 0,
      dailyPrayerReminderNotificationId: null,
      pauseDistractingAppsDuringPrayer: false,
      dailyReminderHidePanelOnHomeAfterExit: false,
      prayerGroupsCatalog: [...DEFAULT_PRAYER_GROUP_CATALOG],
      hiddenSavedVerseKeys: [] as string[],
      standalonePinnedVerses: [] as Scripture[],
      groupMembers: [] as GroupMember[],
      ...createDefaultState(),
      setHasHydrated: (value) => {
        set({ _hasHydrated: value });
      },
      setPrayerRevealInverted: (value) => {
        set({ prayerRevealInverted: value });
      },
      setCompletedPrayerSessionPrayerId: (prayerId) => {
        set({ completedPrayerSessionPrayerId: prayerId });
      },
      setUserProfile: (next) => {
        syncI18nLanguage(next.language);
        set({ userProfile: next });
      },
      updateUserProfile: (updates) => {
        if (updates.language) {
          syncI18nLanguage(updates.language);
        }

        set((state) => ({
          userProfile: {
            ...state.userProfile,
            ...updates,
          },
        }));
      },
      completeOnboarding: () => {
        set({ hasCompletedOnboarding: true });
      },
      setAuthDeferred: (value) => {
        set({ authDeferred: value });
      },
      setAuthenticatedUser: ({ authUserId, email, displayName, sessionToken, refreshToken }) => {
        set((state) => ({
          authDeferred: false,
          isAuthenticated: true,
          authSessionToken: sessionToken,
          authRefreshToken: refreshToken ?? null,
          hasCompletedOnboarding: true,
          userProfile: {
            ...state.userProfile,
            id: authUserId,
            authUserId,
            email: email || undefined,
            displayName: displayName.trim() || state.userProfile.displayName,
          },
        }));
      },
      signOutUser: () => {
        void signOutSupabaseAuth();
        set((state) => ({
          authDeferred: false,
          isAuthenticated: false,
          authSessionToken: null,
          authRefreshToken: null,
          lastPrayerGeneratedAt: null,
          completedPrayerSessionPrayerId: null,
          prayerList: [],
          groupMembers: [],
          prayerGroupsCatalog: ensurePersonalGroupInCatalog([...DEFAULT_PRAYER_GROUP_CATALOG]),
          userProfile: {
            ...state.userProfile,
            id: DEFAULT_USER_PROFILE.id,
            authUserId: undefined,
            email: undefined,
            displayName: DEFAULT_USER_PROFILE.displayName,
          },
        }));
      },
      hydratePrayerDataFromRemote: async () => {
        const token = get().authSessionToken;
        if (!token) {
          return;
        }
        const list = await fetchRemotePrayerList(token);
        set({ prayerList: list });
      },
      setLastPrayerGenerated: (dateString) => {
        set({ lastPrayerGeneratedAt: dateString });
      },
      resetOnboarding: () => {
        set({ hasCompletedOnboarding: false, authDeferred: false });
      },
      resetDailyPrayer: () => {
        set({ lastPrayerGeneratedAt: null, completedPrayerSessionPrayerId: null });
      },
      debugFullReset: async () => {
        const prev = get();
        await rescheduleDailyPrayerReminder({
          enabled: false,
          hour: prev.dailyPrayerReminderHour,
          minute: prev.dailyPrayerReminderMinute,
          existingId: prev.dailyPrayerReminderNotificationId,
        });
        await AsyncStorage.clear();
        const defaults = createDefaultState();
        syncI18nLanguage(defaults.userProfile.language);
        set({
          _hasHydrated: true,
          debugPaletteIndex: null,
          prayerRevealInverted: false,
          completedPrayerSessionPrayerId: null,
          dailyPrayerReminderEnabled: false,
          dailyPrayerReminderHour: 8,
          dailyPrayerReminderMinute: 0,
          dailyPrayerReminderNotificationId: null,
          pauseDistractingAppsDuringPrayer: false,
          dailyReminderHidePanelOnHomeAfterExit: false,
          prayerGroupsCatalog: [...DEFAULT_PRAYER_GROUP_CATALOG],
          hiddenSavedVerseKeys: [],
          standalonePinnedVerses: [],
          groupMembers: [],
          ...defaults,
        });
      },
      refreshDailySeed: () => {
        set((state) => {
          const now = new Date();
          const dateSeed = now.toISOString().split('T')[0];
          const eventData = getEventData(now, state.userProfile.region);
          const nextSeed = eventData ? `holiday-${eventData.holidayName}-${dateSeed}` : dateSeed;

          if (
            state.userProfile.themeSeed === nextSeed &&
            state.activeSpecialEvent?.holidayName === eventData?.holidayName
          ) {
            return state;
          }

          return {
            userProfile: {
              ...state.userProfile,
              themeSeed: nextSeed,
            },
            activeSpecialEvent: eventData,
          };
        });
      },
      setDailyPrayers: (prayers) => {
        set({ dailyPrayers: prayers });
      },
      upsertDailyPrayer: (prayer) => {
        set((state) => {
          const index = state.dailyPrayers.findIndex((entry) => entry.id === prayer.id);
          if (index === -1) {
            return { dailyPrayers: [prayer, ...state.dailyPrayers] };
          }

          const updated = [...state.dailyPrayers];
          updated[index] = prayer;
          return { dailyPrayers: updated };
        });
      },
      togglePrayerSaved: (prayerId, isSaved) => {
        set((state) => ({
          dailyPrayers: state.dailyPrayers.map((prayer) =>
            prayer.id === prayerId ? { ...prayer, isSaved } : prayer
          ),
        }));
      },
      setPrayerList: (items) => {
        set({ prayerList: items });
      },
      upsertPrayerListItem: (item) => {
        const tags = normalizePrayerGroups(item.groups ?? []);
        const groups = tags.length === 0 ? [PERSONAL_PRAYER_GROUP_KEY] : tags;
        const normalizedItem: PrayerListItem = { ...item, groups };
        set((state) => {
          const index = state.prayerList.findIndex((entry) => entry.id === normalizedItem.id);
          if (index === -1) {
            return { prayerList: [normalizedItem, ...state.prayerList] };
          }

          const updated = [...state.prayerList];
          updated[index] = normalizedItem;
          return { prayerList: updated };
        });
      },
      deletePrayerListItem: (id) => {
        set((state) => ({
          prayerList: state.prayerList.map((entry) =>
            entry.id === id ? { ...entry, isDeleted: true } : entry
          ),
        }));
      },
      cycleDebugPalette: () => {
        set((state) => {
          const max = PALETTE_DAY_COUNT;
          const current = state.debugPaletteIndex;
          if (current === null) {
            return { debugPaletteIndex: 1 };
          }
          if (current >= max) {
            return { debugPaletteIndex: null };
          }
          return { debugPaletteIndex: current + 1 };
        });
      },
      setDebugPaletteIndex: (index) => {
        if (index === null) {
          set({ debugPaletteIndex: null });
          return;
        }
        if (index >= 1 && index <= PALETTE_DAY_COUNT) {
          set({ debugPaletteIndex: index });
        }
      },
      setDailyPrayerReminderEnabled: async (enabled: boolean) => {
        const prev = get();
        const result = await rescheduleDailyPrayerReminder({
          enabled,
          hour: prev.dailyPrayerReminderHour,
          minute: prev.dailyPrayerReminderMinute,
          existingId: prev.dailyPrayerReminderNotificationId,
        });
        const nextEnabled = result.permissionDenied ? false : enabled;
        set({
          dailyPrayerReminderEnabled: nextEnabled,
          dailyPrayerReminderNotificationId: result.notificationId,
          dailyReminderHidePanelOnHomeAfterExit: false,
        });
        return result;
      },
      setDailyPrayerReminderTime: async (hour: number, minute: number) => {
        set({ dailyPrayerReminderHour: hour, dailyPrayerReminderMinute: minute });
        const s = get();
        if (!s.dailyPrayerReminderEnabled) {
          return { notificationId: null, permissionDenied: false };
        }
        const result = await rescheduleDailyPrayerReminder({
          enabled: true,
          hour,
          minute,
          existingId: s.dailyPrayerReminderNotificationId,
        });
        set({
          dailyPrayerReminderNotificationId: result.notificationId,
          ...(result.permissionDenied ? { dailyPrayerReminderEnabled: false } : {}),
        });
        return result;
      },
      setPauseDistractingAppsDuringPrayer: (enabled: boolean) => {
        set({ pauseDistractingAppsDuringPrayer: enabled });
      },
      noteDailyReminderAppBackgrounded: () => {
        const s = get();
        if (s.dailyPrayerReminderEnabled) {
          set({ dailyReminderHidePanelOnHomeAfterExit: true });
        }
      },
      registerPrayerGroup: (raw) => {
        const name = raw.trim();
        if (!name || isPersonalPrayerGroup(name)) {
          return;
        }
        set((state) => {
          const dup = state.prayerGroupsCatalog.some(
            (g) => g.toLowerCase() === name.toLowerCase()
          );
          if (dup) {
            return state;
          }
          const prayerGroupsCatalog = sortPrayerGroupCatalogKeys([
            ...state.prayerGroupsCatalog,
            name,
          ]);
          return { prayerGroupsCatalog };
        });
      },
      hideVerseFromSavedList: (verseKey) => {
        if (!verseKey.trim()) {
          return;
        }
        set((state) => {
          if (state.hiddenSavedVerseKeys.includes(verseKey)) {
            return state;
          }
          return {
            hiddenSavedVerseKeys: [...state.hiddenSavedVerseKeys, verseKey],
            standalonePinnedVerses: state.standalonePinnedVerses.filter(
              (v) => verseKeyForScripture(v) !== verseKey
            ),
          };
        });
      },
      pinVerseToSavedList: (verse) => {
        const ref = verse.reference?.trim() ?? '';
        const text = verse.text?.trim() ?? '';
        if (!text && !ref) {
          return;
        }
        const normalized: Scripture = { reference: ref, text };
        const key = verseKeyForScripture(normalized);
        set((state) => {
          if (state.standalonePinnedVerses.some((v) => verseKeyForScripture(v) === key)) {
            return state;
          }
          for (const p of state.dailyPrayers) {
            if (!p.isSaved) {
              continue;
            }
            for (const v of collectVersesFromPrayer(p)) {
              if (verseKeyForScripture(v) === key) {
                return state;
              }
            }
          }
          if (state.hiddenSavedVerseKeys.includes(key)) {
            return {
              standalonePinnedVerses: [...state.standalonePinnedVerses, normalized],
              hiddenSavedVerseKeys: state.hiddenSavedVerseKeys.filter((k) => k !== key),
            };
          }
          return {
            standalonePinnedVerses: [...state.standalonePinnedVerses, normalized],
          };
        });
      },
      addGroupMember: ({ groupKey, email, permissions }) => {
        const addr = email.trim();
        if (!addr) {
          return;
        }
        const gk = groupKey.trim();
        if (isPersonalPrayerGroup(gk)) {
          return;
        }
        const id = `gmem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        const row: GroupMember = {
          id,
          groupKey: gk,
          email: addr,
          permissions: {
            canEditPrayerRequests: permissions.canEditPrayerRequests,
            canManageMembers: permissions.canManageMembers,
          },
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ groupMembers: [...state.groupMembers, row] }));
      },
      updateGroupMember: (id, updates) => {
        set((state) => ({
          groupMembers: state.groupMembers.map((m) => {
            if (m.id !== id) {
              return m;
            }
            const nextEmail = updates.email?.trim();
            return {
              ...m,
              email: nextEmail && nextEmail.length > 0 ? nextEmail : m.email,
              permissions: updates.permissions
                ? {
                    ...m.permissions,
                    ...updates.permissions,
                  }
                : m.permissions,
            };
          }),
        }));
      },
      removeGroupMember: (id) => {
        set((state) => ({
          groupMembers: state.groupMembers.filter((m) => m.id !== id),
        }));
      },
    }),
    {
      name: 'prayer-app-storage',
      storage: createJSONStorage(() => AsyncStorage),
      version: 14,
      migrate: (persistedState, version) => {
        const base =
          persistedState && typeof persistedState === 'object'
            ? { ...(persistedState as Record<string, unknown>) }
            : {};
        let next: Record<string, unknown> = { ...base };
        if (version < 2) {
          next = { ...next, hiddenSavedVerseKeys: [] as string[] };
        }
        if (version < 3) {
          next = { ...next, groupMembers: [] as GroupMember[] };
        }
        if (version < 4) {
          const raw = next.groupMembers;
          if (Array.isArray(raw)) {
            const migrated: GroupMember[] = raw.map((entry) => {
              const r = entry as Record<string, unknown>;
              const fromEmail = typeof r.email === 'string' ? r.email.trim() : '';
              const fromLegacy =
                typeof r.displayName === 'string' ? r.displayName.trim() : '';
              const email = fromEmail || fromLegacy;
              const perm = r.permissions as GroupMemberPermissions | undefined;
              return {
                id:
                  typeof r.id === 'string' && r.id.length > 0
                    ? r.id
                    : `gmem-mig-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
                groupKey: typeof r.groupKey === 'string' ? r.groupKey : '',
                email,
                permissions: {
                  canEditPrayerRequests: Boolean(perm?.canEditPrayerRequests),
                  canManageMembers: Boolean(perm?.canManageMembers),
                },
                createdAt:
                  typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
              };
            });
            next = { ...next, groupMembers: migrated };
          }
        }
        if (version < 5) {
          const pl = next.prayerList;
          if (Array.isArray(pl)) {
            next = {
              ...next,
              prayerList: pl.map((entry) => migratePrayerListItemDefaults(entry)),
            };
          }
        }
        if (version < 6) {
          const pl = next.prayerList;
          if (Array.isArray(pl)) {
            next = {
              ...next,
              prayerList: pl.map((entry) => {
                const migrated = migratePrayerListItemDefaults(entry);
                const cleaned = { ...(migrated as unknown as Record<string, unknown>) };
                delete cleaned.prayerReminderEventAt;
                delete cleaned.prayerReminderOffsetMinutes;
                return cleaned as unknown as PrayerListItem;
              }),
            };
          }
        }
        if (version < 7) {
          const pl = next.prayerList;
          if (Array.isArray(pl)) {
            next = {
              ...next,
              prayerList: pl.map((entry) => {
                const p = entry as Record<string, unknown>;
                let groups: string[] = [];
                if (Array.isArray(p.groups)) {
                  groups = normalizePrayerGroups(
                    (p.groups as unknown[]).filter((x): x is string => typeof x === 'string')
                  );
                } else if (typeof p.group === 'string' && p.group.trim()) {
                  groups = normalizePrayerGroups([p.group]);
                }
                const { group: _drop, ...rest } = p;
                return { ...rest, groups } as unknown as PrayerListItem;
              }),
            };
          }
        }
        if (version < 8) {
          const cat = next.prayerGroupsCatalog;
          if (Array.isArray(cat)) {
            const strings = cat.filter((x): x is string => typeof x === 'string');
            next = { ...next, prayerGroupsCatalog: ensurePersonalGroupInCatalog(strings) };
          } else {
            next = { ...next, prayerGroupsCatalog: [...DEFAULT_PRAYER_GROUP_CATALOG] };
          }
          const pl = next.prayerList;
          if (Array.isArray(pl)) {
            next = {
              ...next,
              prayerList: pl.map((entry) => {
                const migrated = migratePrayerListItemDefaults(entry);
                const r = migrated as unknown as Record<string, unknown>;
                const rawGroups = r.groups;
                let groups: string[] = [];
                if (Array.isArray(rawGroups)) {
                  groups = normalizePrayerGroups(
                    (rawGroups as unknown[]).filter((x): x is string => typeof x === 'string')
                  );
                }
                const groupsFinal =
                  groups.length === 0 ? [PERSONAL_PRAYER_GROUP_KEY] : groups;
                return { ...migrated, groups: groupsFinal } as PrayerListItem;
              }),
            };
          }
          const gm = next.groupMembers;
          if (Array.isArray(gm)) {
            const cleaned = (gm as GroupMember[])
              .map((m) => ({
                ...m,
                groupKey:
                  typeof m.groupKey === 'string' && m.groupKey.trim() === ''
                    ? PERSONAL_PRAYER_GROUP_KEY
                    : m.groupKey,
              }))
              .filter((m) => !isPersonalPrayerGroup(m.groupKey));
            next = { ...next, groupMembers: cleaned };
          }
        }
        if (version < 9) {
          const cat = next.prayerGroupsCatalog;
          if (Array.isArray(cat)) {
            const strings = cat.filter((x): x is string => typeof x === 'string');
            next = { ...next, prayerGroupsCatalog: ensurePersonalGroupInCatalog(strings) };
          } else {
            next = { ...next, prayerGroupsCatalog: [...DEFAULT_PRAYER_GROUP_CATALOG] };
          }
        }
        if (version < 10) {
          next = {
            ...next,
            isAuthenticated: false,
            authSessionToken: null,
          };
        }
        if (version < 11) {
          next = {
            ...next,
            authRefreshToken: null,
            prayerList: [],
            groupMembers: [],
            hiddenSavedVerseKeys: [],
            dailyPrayers: [],
            prayerGroupsCatalog: ensurePersonalGroupInCatalog([...DEFAULT_PRAYER_GROUP_CATALOG]),
            activeSpecialEvent: null,
          };
        }
        if (version < 12) {
          next = {
            ...next,
            authDeferred: false,
          };
        }
        if (version < 14) {
          next = {
            ...next,
            standalonePinnedVerses: [] as Scripture[],
          };
        }
        return next;
      },
      partialize: (state) => ({
        userProfile: state.userProfile,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        authDeferred: state.authDeferred,
        isAuthenticated: state.isAuthenticated,
        authSessionToken: state.authSessionToken,
        authRefreshToken: state.authRefreshToken,
        lastPrayerGeneratedAt: state.lastPrayerGeneratedAt,
        debugPaletteIndex: state.debugPaletteIndex,
        completedPrayerSessionPrayerId: state.completedPrayerSessionPrayerId,
        dailyPrayerReminderEnabled: state.dailyPrayerReminderEnabled,
        dailyPrayerReminderHour: state.dailyPrayerReminderHour,
        dailyPrayerReminderMinute: state.dailyPrayerReminderMinute,
        dailyPrayerReminderNotificationId: state.dailyPrayerReminderNotificationId,
        pauseDistractingAppsDuringPrayer: state.pauseDistractingAppsDuringPrayer,
        dailyReminderHidePanelOnHomeAfterExit: state.dailyReminderHidePanelOnHomeAfterExit,
        dailyPrayers: state.dailyPrayers,
        hiddenSavedVerseKeys: state.hiddenSavedVerseKeys,
        standalonePinnedVerses: state.standalonePinnedVerses,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
        if (state?.userProfile.language) {
          syncI18nLanguage(state.userProfile.language);
        }
        state?.refreshDailySeed();
        const merged = useAppStore.getState();
        if (!merged.prayerGroupsCatalog) {
          useAppStore.setState({ prayerGroupsCatalog: [...DEFAULT_PRAYER_GROUP_CATALOG] });
        } else {
          useAppStore.setState({
            prayerGroupsCatalog: ensurePersonalGroupInCatalog(merged.prayerGroupsCatalog),
          });
        }
        if (!merged.groupMembers) {
          useAppStore.setState({ groupMembers: [] });
        }
        if (!merged.standalonePinnedVerses) {
          useAppStore.setState({ standalonePinnedVerses: [] });
        }
      },
    }
  )
);
