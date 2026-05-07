import { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppScreen } from '../../components/AppScreen';
import { AppText } from '../../components/AppText';
import { OrganicOrbButton } from '../../components/OrganicOrbButton';
import { SignInRequiredModal } from '../../components/SignInRequiredModal';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAppStore } from '../../hooks/useAppStore';
import * as Crypto from 'expo-crypto';
import { upsertRemotePrayerRequest } from '../../data/remote/prayerRemote';
import {
  getPrayerGroupDisplayLabel,
  isPersonalPrayerGroup,
  normalizePrayerGroups,
  PERSONAL_PRAYER_GROUP_KEY,
  PUBLIC_PRAYER_GROUP_KEY,
  sortPrayerGroupCatalogKeys,
} from '../../logic/prayerRequestGroups';
import {
  reschedulePrayerRequestReminder,
} from '../../logic/prayerRequestReminderNotifications';
import type { PrayerListItem } from '../../types';

const SCREEN_HORIZONTAL_PADDING = 24;

function paramEditId(raw: string | string[] | undefined): string | undefined {
  if (raw == null) {
    return undefined;
  }
  return Array.isArray(raw) ? raw[0] : raw;
}

function firstParam(raw: string | string[] | undefined): string | undefined {
  if (raw == null) {
    return undefined;
  }
  return Array.isArray(raw) ? raw[0] : raw;
}

const PUBLIC_REQUEST_LIMIT_WINDOW_DAYS = 7;

export default function ListScreen() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const { editId: editIdParam, mode: modeParam } = useLocalSearchParams<{
    editId?: string;
    mode?: string;
  }>();
  const editId = paramEditId(editIdParam);
  const mode = firstParam(modeParam);
  const isPublicSelfMode = mode === 'public-self' && !editId;
  const upsertPrayerListItem = useAppStore((state) => state.upsertPrayerListItem);
  const registerPrayerGroup = useAppStore((state) => state.registerPrayerGroup);
  const prayerGroupsCatalog = useAppStore((state) => state.prayerGroupsCatalog);
  const prayerList = useAppStore((state) => state.prayerList);
  const userProfile = useAppStore((state) => state.userProfile);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const authSessionToken = useAppStore((state) => state.authSessionToken);
  const hasHydrated = useAppStore((state) => state._hasHydrated);
  const localOnlyMode = !isAuthenticated || !authSessionToken;

  const [name, setName] = useState('');
  const [need, setNeed] = useState('');
  const [selectedGroups, setSelectedGroups] = useState<string[]>([PERSONAL_PRAYER_GROUP_KEY]);
  const [newGroupModalOpen, setNewGroupModalOpen] = useState(false);
  const [newGroupModalDraft, setNewGroupModalDraft] = useState('');
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [signInModalMessage, setSignInModalMessage] = useState<string | undefined>(undefined);

  const groupSuggestions = useMemo(() => {
    if (localOnlyMode) {
      return [PERSONAL_PRAYER_GROUP_KEY];
    }
    const set = new Set<string>(prayerGroupsCatalog);
    prayerList.forEach((p) => {
      normalizePrayerGroups(p.groups ?? []).forEach((g) => set.add(g));
    });
    return sortPrayerGroupCatalogKeys(Array.from(set));
  }, [localOnlyMode, prayerGroupsCatalog, prayerList]);

  const groupPillChoices = useMemo(() => {
    const set = new Set<string>(groupSuggestions);
    selectedGroups.forEach((g) => set.add(g));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [groupSuggestions, selectedGroups]);

  const editingItem = useMemo(
    () =>
      editId ? prayerList.find((p) => p.id === editId && !p.isDeleted) : undefined,
    [prayerList, editId]
  );

  useEffect(() => {
    if (!editId) {
      setName(isPublicSelfMode ? userProfile.displayName.trim() : '');
      setNeed('');
      setSelectedGroups(
        !localOnlyMode && isPublicSelfMode
          ? [PERSONAL_PRAYER_GROUP_KEY, PUBLIC_PRAYER_GROUP_KEY]
          : [PERSONAL_PRAYER_GROUP_KEY]
      );
      setNewGroupModalOpen(false);
      setNewGroupModalDraft('');
      return;
    }
    const found = prayerList.find((p) => p.id === editId && !p.isDeleted);
    if (found) {
      setName(found.targetName);
      setNeed(found.requestDetails);
      setSelectedGroups(normalizePrayerGroups(found.groups ?? []));
    }
  }, [editId, localOnlyMode, prayerList, isPublicSelfMode, userProfile.displayName]);

  useEffect(() => {
    if (!editId || !hasHydrated) {
      return;
    }
    if (!editingItem) {
      router.replace('/(tabs)');
    }
  }, [editId, editingItem, hasHydrated]);

  const normalizedTags = useMemo(
    () => normalizePrayerGroups(selectedGroups),
    [selectedGroups]
  );

  const canSave =
    name.trim().length > 0 &&
    need.trim().length > 0 &&
    normalizedTags.length > 0 &&
    (!editId || !!editingItem);

  const onSave = async () => {
    if (!canSave) {
      return;
    }

    if (!localOnlyMode && isPublicSelfMode) {
      const nowMs = Date.now();
      const windowMs = PUBLIC_REQUEST_LIMIT_WINDOW_DAYS * 24 * 60 * 60 * 1000;
      const recentPublicCount = prayerList.filter((p) => {
        if (p.isDeleted || !p.isPublic) {
          return false;
        }
        if ((p.createdByUserId ?? userProfile.id) !== userProfile.id) {
          return false;
        }
        const createdMs = new Date(p.createdAt).getTime();
        if (Number.isNaN(createdMs)) {
          return false;
        }
        return nowMs - createdMs < windowMs;
      }).length;
      if (recentPublicCount >= 1) {
        Alert.alert(t('list.publicLimitTitle'), t('list.publicLimitBody'));
        return;
      }
    }

    const groups = localOnlyMode
      ? [PERSONAL_PRAYER_GROUP_KEY]
      : normalizePrayerGroups(selectedGroups);
    groups.forEach((g) => registerPrayerGroup(g));

    const base: PrayerListItem = {
      id: editId && editingItem ? editingItem.id : Crypto.randomUUID(),
      targetName: name.trim(),
      requestDetails: need.trim(),
      groups,
      isPublic: localOnlyMode ? false : (editingItem?.isPublic ?? isPublicSelfMode),
      isAnswered: editingItem?.isAnswered ?? false,
      isDeleted: false,
      createdAt: editingItem?.createdAt ?? new Date().toISOString(),
      createdByUserId: editingItem?.createdByUserId ?? userProfile.id,
      requestUpdateText: editingItem?.requestUpdateText,
      requestUpdateAt: editingItem?.requestUpdateAt,
      requestUpdates: editingItem?.requestUpdates,
      praiseReportText: editingItem?.praiseReportText,
      prayerReminderEnabled: editingItem?.prayerReminderEnabled ?? false,
      prayerReminderAt: editingItem?.prayerReminderAt ?? null,
      prayerReminderNotificationId: editingItem?.prayerReminderNotificationId ?? null,
      prayerRealtimeUpdatesEnabled: editingItem?.prayerRealtimeUpdatesEnabled ?? false,
    };

    const sched = await reschedulePrayerRequestReminder(base);
    const finalItem: PrayerListItem = {
      ...base,
      prayerReminderNotificationId: sched.notificationId,
    };

    if (editId && editingItem) {
      upsertPrayerListItem(finalItem);
      if (!localOnlyMode && authSessionToken) {
        await upsertRemotePrayerRequest(authSessionToken, finalItem);
      }
      if (sched.permissionDenied && finalItem.prayerReminderEnabled) {
        Alert.alert(t('list.reminderPermissionTitle'), t('list.reminderPermissionBody'));
      } else if (sched.skippedPast && finalItem.prayerReminderEnabled) {
        Alert.alert(t('list.reminderPastTitle'), t('list.reminderPastBody'));
      }
      router.replace(`/prayer-request/${editId}`);
      return;
    }

    upsertPrayerListItem(finalItem);
    if (!localOnlyMode && authSessionToken) {
      await upsertRemotePrayerRequest(authSessionToken, finalItem);
    }
    if (sched.permissionDenied && finalItem.prayerReminderEnabled) {
      Alert.alert(t('list.reminderPermissionTitle'), t('list.reminderPermissionBody'));
    } else if (sched.skippedPast && finalItem.prayerReminderEnabled) {
      Alert.alert(t('list.reminderPastTitle'), t('list.reminderPastBody'));
    }
    setName('');
    setNeed('');
    setSelectedGroups(
      !localOnlyMode && isPublicSelfMode
        ? [PERSONAL_PRAYER_GROUP_KEY, PUBLIC_PRAYER_GROUP_KEY]
        : [PERSONAL_PRAYER_GROUP_KEY]
    );
    setNewGroupModalOpen(false);
    setNewGroupModalDraft('');
    router.replace('/(tabs)');
  };

  const ink = theme.colors.text;
  const mutedInk = theme.colors.mutedText;
  const surface = theme.colors.surface;
  const brand = theme.colors.primary;

  const toggleGroup = (label: string) => {
    if (localOnlyMode) {
      setSelectedGroups([PERSONAL_PRAYER_GROUP_KEY]);
      return;
    }
    const key = label.trim();
    if (!key) {
      return;
    }
    setSelectedGroups((prev) => {
      const set = new Set(normalizePrayerGroups(prev));
      if (set.has(key)) {
        set.delete(key);
      } else {
        set.add(key);
      }
      return normalizePrayerGroups(Array.from(set));
    });
  };

  const openNewGroupModal = () => {
    if (localOnlyMode) {
      setSignInModalMessage(t('authGate.bodyNewGroup'));
      setSignInModalOpen(true);
      return;
    }
    setNewGroupModalDraft('');
    setNewGroupModalOpen(true);
  };

  const closeNewGroupModal = () => {
    setNewGroupModalOpen(false);
    setNewGroupModalDraft('');
  };

  const confirmNewGroup = () => {
    const next = newGroupModalDraft.trim();
    if (!next) {
      return;
    }
    if (isPersonalPrayerGroup(next)) {
      Alert.alert(t('list.personalGroupReservedTitle'), t('list.personalGroupReservedBody'));
      return;
    }
    registerPrayerGroup(next);
    setSelectedGroups((prev) => normalizePrayerGroups([...prev, next]));
    closeNewGroupModal();
  };

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <AppScreen style={styles.screen}>
      <View style={[styles.navRow, { paddingTop: Math.max(insets.top, 12) }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('ui.back')}
          hitSlop={12}
          onPress={goBack}
          style={({ pressed }) => [styles.backHit, { opacity: pressed ? 0.55 : 1 }]}
        >
          <AppText baseSize={17} tone="primary" style={styles.backChevron}>
            ‹
          </AppText>
          <AppText baseSize={17} tone="primary" style={styles.backLabel}>
            {t('ui.back')}
          </AppText>
        </Pressable>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.stack}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={false}
      >
        <AppText baseSize={30} style={[styles.title, { color: theme.colors.text }]}>
          {editId ? t('list.editPrayerRequestTitle') : t('list.newPrayerRequestTitle')}
        </AppText>

        <View style={styles.form}>
          <AppText baseSize={13} style={[styles.fieldLabel, { color: theme.colors.text }]}>
            {t('list.nameLabel')}
          </AppText>
          <TextInput
            accessibilityLabel={t('list.namePlaceholder')}
            placeholder={t('list.namePlaceholder')}
            placeholderTextColor={theme.colors.mutedText}
            value={name}
            onChangeText={setName}
            style={[
              styles.input,
              {
                color: theme.colors.text,
                backgroundColor:
                  theme.mode === 'dark' ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.04)',
              },
            ]}
          />
          <AppText baseSize={13} style={[styles.fieldLabel, { color: theme.colors.text }]}>
            {t('list.needLabel')}
          </AppText>
          <TextInput
            accessibilityLabel={t('list.needPlaceholder')}
            placeholder={t('list.needPlaceholder')}
            placeholderTextColor={theme.colors.mutedText}
            value={need}
            onChangeText={setNeed}
            multiline
            style={[
              styles.inputLarge,
              {
                color: theme.colors.text,
                backgroundColor:
                  theme.mode === 'dark' ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.04)',
              },
            ]}
          />

          <AppText baseSize={13} style={[styles.fieldLabel, { color: theme.colors.text }]}>
            {t('list.groupsLabel')}
          </AppText>
          <View style={styles.groupPillWrap}>
            {groupPillChoices.map((label) => {
              const selected = normalizedTags.includes(label);
              const displayLabel = getPrayerGroupDisplayLabel(label, t);
              return (
                <Pressable
                  key={label}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={displayLabel}
                  onPress={() => toggleGroup(label)}
                  style={({ pressed }) => [
                    styles.groupPill,
                    {
                      backgroundColor: selected ? brand : surface,
                      borderColor: selected ? brand : mutedInk,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}
                >
                  <AppText
                    baseSize={14}
                    style={{
                      color: selected ? theme.colors.onPrimary : ink,
                      fontWeight: '600',
                    }}
                  >
                    {displayLabel}
                  </AppText>
                </Pressable>
              );
            })}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('list.addGroupPillA11y')}
              onPress={openNewGroupModal}
              style={({ pressed }) => [
                styles.addGroupPill,
                {
                  backgroundColor: surface,
                  borderColor: mutedInk,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <Ionicons name="add" size={22} color={brand} />
            </Pressable>
          </View>

          <View
            style={[
              styles.orbBleed,
              {
                marginHorizontal: -SCREEN_HORIZONTAL_PADDING,
              },
            ]}
          >
            <OrganicOrbButton
              label={t('ui.save')}
              accentColor={theme.colors.primary}
              labelColor={theme.colors.background}
              onPress={onSave}
              disabled={!canSave}
              accessibilityLabel={t('list.savePrayerRequestA11y')}
              containerStyle={styles.orbContainer}
              rayReachMultiplier={1.22}
            />
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={newGroupModalOpen}
        transparent
        animationType="fade"
        onRequestClose={closeNewGroupModal}
      >
        <View style={styles.newGroupModalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('ui.cancel')}
            onPress={closeNewGroupModal}
            style={[styles.newGroupModalBackdrop, StyleSheet.absoluteFillObject]}
          />
          <View
            style={[
              styles.newGroupModalCard,
              { backgroundColor: theme.colors.background },
            ]}
          >
            <AppText baseSize={18} style={[styles.newGroupModalTitle, { color: ink }]}>
              {t('list.newGroupModalTitle')}
            </AppText>
            <TextInput
              accessibilityLabel={t('list.newGroupPlaceholder')}
              placeholder={t('list.newGroupPlaceholder')}
              placeholderTextColor={mutedInk}
              value={newGroupModalDraft}
              onChangeText={setNewGroupModalDraft}
              onSubmitEditing={confirmNewGroup}
              autoFocus
              style={[
                styles.newGroupModalInput,
                { color: ink, backgroundColor: surface },
              ]}
            />
            <View style={styles.newGroupModalActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('ui.cancel')}
                onPress={closeNewGroupModal}
                style={({ pressed }) => [styles.newGroupModalButton, { opacity: pressed ? 0.65 : 1 }]}
              >
                <AppText baseSize={16} style={{ color: mutedInk, fontWeight: '600' }}>
                  {t('ui.cancel')}
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('list.newGroupAdd')}
                onPress={confirmNewGroup}
                style={({ pressed }) => [
                  styles.newGroupModalButtonPrimary,
                  { backgroundColor: brand, opacity: pressed ? 0.88 : 1 },
                ]}
              >
                <AppText baseSize={16} style={{ color: theme.colors.onPrimary, fontWeight: '600' }}>
                  {t('list.newGroupAdd')}
                </AppText>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <SignInRequiredModal
        visible={signInModalOpen}
        message={signInModalMessage}
        onClose={() => {
          setSignInModalOpen(false);
          setSignInModalMessage(undefined);
        }}
      />

    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    paddingBottom: 28,
  },
  scroll: {
    overflow: 'visible',
  },
  navRow: {
    marginHorizontal: -4,
    marginBottom: 8,
  },
  backHit: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
    paddingVertical: 8,
    paddingRight: 16,
  },
  backChevron: {
    fontSize: 28,
    lineHeight: 32,
    marginTop: -2,
    fontWeight: '400',
  },
  backLabel: {
    fontWeight: '600',
  },
  stack: {
    gap: 20,
    paddingBottom: 40,
    overflow: 'visible',
  },
  title: {
    fontWeight: '700',
  },
  form: {
    gap: 10,
    overflow: 'visible',
  },
  fieldLabel: {
    fontWeight: '700',
    letterSpacing: 0.4,
    marginTop: 4,
  },
  groupSelector: {
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  groupPillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  groupPill: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  addGroupPill: {
    width: 40,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newGroupModalRoot: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  newGroupModalBackdrop: {
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  newGroupModalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 16,
    padding: 20,
    gap: 14,
  },
  newGroupModalTitle: {
    fontWeight: '700',
  },
  newGroupModalInput: {
    minHeight: 48,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  newGroupModalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  newGroupModalButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  newGroupModalButtonPrimary: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  reminderHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
  },
  iosPickerRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  iosPickerBackdrop: {
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  iosPickerSheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 8,
  },
  iosPickerWidget: {
    alignSelf: 'stretch',
  },
  iosPickerDone: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  input: {
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    lineHeight: 22,
  },
  inputLarge: {
    minHeight: 100,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    lineHeight: 22,
    textAlignVertical: 'top',
  },
  orbBleed: {
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 8,
    overflow: 'visible',
  },
  orbContainer: {
    marginTop: 0,
    paddingTop: 0,
    paddingBottom: 0,
  },
});
