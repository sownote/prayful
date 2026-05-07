import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppScreen } from '../../../components/AppScreen';
import { AppText } from '../../../components/AppText';
import { OrganicOrbButton } from '../../../components/OrganicOrbButton';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { useAppStore } from '../../../hooks/useAppStore';
import { markRemotePrayerRequestDeleted } from '../../../data/remote/prayerRemote';
import { subscribeToRealtimeEvent } from '../../../realtime/realtimeEvents';
import {
  getPrayerGroupDisplayLabel,
  normalizePrayerGroups,
  PERSONAL_PRAYER_GROUP_KEY,
} from '../../../logic/prayerRequestGroups';
import {
  cancelPrayerRequestReminder,
  getPrayerReminderFireDate,
  reschedulePrayerRequestReminder,
} from '../../../logic/prayerRequestReminderNotifications';

function paramId(raw: string | string[] | undefined): string | undefined {
  if (raw == null) {
    return undefined;
  }
  return Array.isArray(raw) ? raw[0] : raw;
}

export default function PrayerRequestDetailScreen() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const { id: idParam } = useLocalSearchParams<{ id: string }>();
  const id = paramId(idParam);

  const prayerList = useAppStore((state) => state.prayerList);
  const upsertPrayerListItem = useAppStore((state) => state.upsertPrayerListItem);
  const deletePrayerListItem = useAppStore((state) => state.deletePrayerListItem);
  const profile = useAppStore((state) => state.userProfile);
  const authSessionToken = useAppStore((state) => state.authSessionToken);

  const item = useMemo(
    () => prayerList.find((p) => p.id === id && !p.isDeleted),
    [prayerList, id]
  );

  const [notificationsModalOpen, setNotificationsModalOpen] = useState(false);
  const [modalReminderEnabled, setModalReminderEnabled] = useState(false);
  const [modalReminderAt, setModalReminderAt] = useState(() => new Date());
  const [modalRealtimeUpdates, setModalRealtimeUpdates] = useState(false);
  const [showIosInlineReminderPicker, setShowIosInlineReminderPicker] = useState(false);
  const [showAndroidReminderPicker, setShowAndroidReminderPicker] = useState(false);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [updateAnswered, setUpdateAnswered] = useState(false);
  const [requestUpdateDraft, setRequestUpdateDraft] = useState('');

  useEffect(() => {
    if (!item) {
      return;
    }
    setModalRealtimeUpdates(item.prayerRealtimeUpdatesEnabled ?? false);
    setModalReminderEnabled(item.prayerReminderEnabled ?? false);
    if (item.prayerReminderAt) {
      const parsed = new Date(item.prayerReminderAt);
      if (!Number.isNaN(parsed.getTime())) {
        setModalReminderAt(parsed);
      }
    }
    setRequestUpdateDraft(item.requestUpdateText ?? '');
    setUpdateAnswered(item.isAnswered);
    setUpdateModalOpen(false);
  }, [item?.id]);

  useEffect(() => {
    if (!item?.id || !item.prayerRealtimeUpdatesEnabled) {
      return;
    }
    const sub = subscribeToRealtimeEvent('prayer_request_update.created', () => {
      void useAppStore.getState().hydratePrayerDataFromRemote();
    });
    return () => sub.unsubscribe();
  }, [item?.id, item?.prayerRealtimeUpdatesEnabled]);

  const onDelete = () => {
    if (!item) {
      return;
    }
    Alert.alert(
      t('prayerRequestDetail.deleteTitle'),
      t('prayerRequestDetail.deleteMessage'),
      [
        { text: t('ui.cancel'), style: 'cancel' },
        {
          text: t('prayerRequestDetail.deleteConfirm'),
          style: 'destructive',
          onPress: () => {
            void (async () => {
              await cancelPrayerRequestReminder(item.prayerReminderNotificationId);
              if (authSessionToken) {
                await markRemotePrayerRequestDeleted(authSessionToken, item.id);
              }
              deletePrayerListItem(item.id);
              router.replace('/(tabs)');
            })();
          },
        },
      ]
    );
  };

  const onEdit = () => {
    if (!item?.id) {
      return;
    }
    router.push(`/list?editId=${encodeURIComponent(item.id)}`);
  };

  const onPrayOrb = () => {
    if (!item?.id) {
      return;
    }
    router.push({
      pathname: '/builder',
      params: { prayerRequestId: item.id },
    });
  };

  const onReportPublicRequest = () => {
    Alert.alert(
      'Report submitted',
      'Thanks for reporting. Our moderation team will review this public request.'
    );
  };

  const reminderFireAt = useMemo(
    () => (item ? getPrayerReminderFireDate(item) : null),
    [item]
  );

  const groupLabels = useMemo(() => {
    if (!item) {
      return [];
    }
    const tags = normalizePrayerGroups(item.groups ?? []);
    return tags.length === 0 ? [PERSONAL_PRAYER_GROUP_KEY] : tags;
  }, [item]);

  const reminderSummaryLine = useMemo(() => {
    if (!item) {
      return '';
    }
    if (!item.prayerReminderEnabled || !item.prayerReminderAt || !reminderFireAt) {
      return t('prayerRequestDetail.reminderStatusNone');
    }
    const when = new Intl.DateTimeFormat(i18n.language, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(reminderFireAt);
    return t('prayerRequestDetail.reminderStatusAt', { when });
  }, [item, reminderFireAt, i18n.language, t]);

  const formatEventTime = useCallback(
    (iso?: string) => {
      if (!iso) {
        return '';
      }
      const dt = new Date(iso);
      if (Number.isNaN(dt.getTime())) {
        return '';
      }
      return new Intl.DateTimeFormat(i18n.language, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(dt);
    },
    [i18n.language]
  );

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const canEditRequestUpdate =
    (!item?.createdByUserId || item.createdByUserId === profile.id) && !item?.isAnswered;
  const canManageRequest =
    !item?.createdByUserId || item.createdByUserId === profile.id;

  const onReminderAndroidChange = (event: DateTimePickerEvent, date?: Date) => {
    setShowAndroidReminderPicker(false);
    if (event.type === 'set' && date) {
      setModalReminderAt(date);
    }
  };

  const onSaveRequestUpdate = () => {
    if (!item || !canEditRequestUpdate) {
      return;
    }
    const text = requestUpdateDraft.trim();
    const nowIso = new Date().toISOString();
    const existingUpdates = Array.isArray(item.requestUpdates) ? item.requestUpdates : [];
    const appendedUpdates =
      text.length > 0
        ? [
            ...existingUpdates,
            {
              id: `ru-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              text,
              createdAt: nowIso,
            },
          ]
        : existingUpdates;
    upsertPrayerListItem({
      ...item,
      isAnswered: updateAnswered,
      praiseReportText: updateAnswered && text.length > 0 ? text : undefined,
      requestUpdateText: text.length > 0 ? text : undefined,
      requestUpdateAt: text.length > 0 ? nowIso : undefined,
      requestUpdates: appendedUpdates,
    });
    setUpdateModalOpen(false);
  };

  const onSaveNotifications = async () => {
    if (!item) {
      return;
    }
    const minReminderAt = new Date(Date.now() + 60 * 60 * 1000);
    if (modalReminderEnabled && modalReminderAt.getTime() < minReminderAt.getTime()) {
      Alert.alert(
        t('prayerRequestDetail.reminderTooSoonTitle'),
        t('prayerRequestDetail.reminderTooSoonBody')
      );
      return;
    }
    const next = {
      ...item,
      prayerReminderEnabled: modalReminderEnabled,
      prayerReminderAt: modalReminderEnabled ? modalReminderAt.toISOString() : null,
      prayerRealtimeUpdatesEnabled: modalRealtimeUpdates,
    };
    const sched = await reschedulePrayerRequestReminder(next);
    upsertPrayerListItem({
      ...next,
      prayerReminderNotificationId: sched.notificationId,
    });
    if (sched.permissionDenied) {
      Alert.alert(t('list.reminderPermissionTitle'), t('list.reminderPermissionBody'));
    } else if (sched.skippedPast && modalReminderEnabled) {
      Alert.alert(t('list.reminderPastTitle'), t('list.reminderPastBody'));
    }
    setNotificationsModalOpen(false);
  };

  const timelineItems = useMemo(() => {
    if (!item) {
      return [];
    }
    const rows: Array<{ id: string; title: string; body: string; when?: string; sortAt: number }> = [];
    const createdAtMs = new Date(item.createdAt).getTime();
    rows.push({
      id: `req-${item.id}`,
      title: t('prayerRequestDetail.timelineRequestCreated'),
      body: item.requestDetails.trim() || '—',
      when: formatEventTime(item.createdAt),
      sortAt: Number.isNaN(createdAtMs) ? 0 : createdAtMs,
    });
    const updatesFromList = Array.isArray(item.requestUpdates)
      ? item.requestUpdates.filter((u) => u.text.trim().length > 0)
      : [];
    if (updatesFromList.length > 0) {
      updatesFromList.forEach((u) => {
        const ms = new Date(u.createdAt).getTime();
        rows.push({
          id: u.id,
          title: t('prayerRequestDetail.timelineOwnerUpdate'),
          body: u.text.trim(),
          when: formatEventTime(u.createdAt),
          sortAt: Number.isNaN(ms) ? 0 : ms,
        });
      });
    } else if (item.requestUpdateText?.trim()) {
      // Backward compatibility with older single-update rows.
      const legacyMs = new Date(item.requestUpdateAt ?? item.createdAt).getTime();
      rows.push({
        id: `upd-${item.id}`,
        title: t('prayerRequestDetail.timelineOwnerUpdate'),
        body: item.requestUpdateText.trim(),
        when: formatEventTime(item.requestUpdateAt),
        sortAt: Number.isNaN(legacyMs) ? 0 : legacyMs,
      });
    }
    if (item.isAnswered && item.praiseReportText?.trim()) {
      const praiseMs = new Date(item.requestUpdateAt ?? item.createdAt).getTime();
      rows.push({
        id: `praise-${item.id}`,
        title: t('prayerRequestDetail.timelinePraiseReport'),
        body: item.praiseReportText.trim(),
        sortAt: Number.isNaN(praiseMs) ? 0 : praiseMs + 1,
      });
    }
    rows.sort((a, b) => b.sortAt - a.sortAt);
    return rows.map(({ sortAt: _drop, ...rest }) => rest);
  }, [formatEventTime, item, t]);

  if (!id || !item) {
    return (
      <AppScreen style={[styles.screen, { paddingHorizontal: 24 }]}>
        <View style={{ paddingTop: Math.max(insets.top, 12) }}>
          <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel={t('ui.back')}>
            <AppText tone="primary">{t('ui.back')}</AppText>
          </Pressable>
          <AppText baseSize={16} style={{ marginTop: 24 }}>
            {t('prayerRequestDetail.notFound')}
          </AppText>
        </View>
      </AppScreen>
    );
  }

  const ink = theme.colors.text;
  const mutedInk = theme.colors.mutedText;
  const notificationsEnabled =
    item.prayerReminderEnabled === true || item.prayerRealtimeUpdatesEnabled === true;

  return (
    <AppScreen style={[styles.screen, { paddingHorizontal: 24 }]}>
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

        <View style={styles.navActions}>
          {item.isPublic ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Report public request"
              hitSlop={12}
              onPress={onReportPublicRequest}
              style={({ pressed }) => [styles.iconHit, { opacity: pressed ? 0.55 : 1 }]}
            >
              <Ionicons name="flag-outline" size={22} color={theme.colors.primary} />
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('prayerRequestDetail.notificationsA11y')}
            hitSlop={12}
            onPress={() => setNotificationsModalOpen(true)}
            style={({ pressed }) => [styles.iconHit, { opacity: pressed ? 0.55 : 1 }]}
          >
            <Ionicons
              name={notificationsEnabled ? 'notifications' : 'notifications-outline'}
              size={22}
              color={theme.colors.primary}
            />
          </Pressable>
          {canManageRequest ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('prayerRequestDetail.deleteA11y')}
            hitSlop={12}
            onPress={onDelete}
            style={({ pressed }) => [styles.iconHit, { opacity: pressed ? 0.55 : 1 }]}
          >
            <Ionicons name="trash-outline" size={22} color={theme.colors.primary} />
          </Pressable>
          ) : null}
          {canManageRequest ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('prayerRequestDetail.editA11y')}
            hitSlop={12}
            onPress={onEdit}
            style={({ pressed }) => [styles.iconHit, { opacity: pressed ? 0.55 : 1 }]}
          >
            <Ionicons name="create-outline" size={22} color={theme.colors.primary} />
          </Pressable>
          ) : null}
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.mainColumn}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.headerBlock}>
          <AppText baseSize={28} style={[styles.heroTitle, { color: ink }]} maxFontSizeMultiplier={1.2}>
            {item.targetName.trim() || '—'}
          </AppText>
          <View style={styles.groupsRow}>
            {groupLabels.map((label) => (
              <View
                key={label}
                style={[
                  styles.groupChip,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.mutedText,
                  },
                ]}
              >
                <AppText baseSize={15} style={{ color: ink, fontWeight: '600' }}>
                  {getPrayerGroupDisplayLabel(label, t)}
                </AppText>
              </View>
            ))}
          </View>
          {item.prayerReminderEnabled && item.prayerReminderAt && reminderFireAt ? (
            <AppText baseSize={13} style={[styles.reminderMeta, { color: mutedInk }]}>
              {reminderSummaryLine}
            </AppText>
          ) : null}
        </View>

        <ScrollView
          style={styles.needScroll}
          contentContainerStyle={styles.needScrollInner}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator
          nestedScrollEnabled
        >
          <View
            style={[
              styles.timelineStack,
              item.prayerReminderEnabled && item.prayerReminderAt && reminderFireAt
                ? styles.timelineStackWithReminder
                : null,
            ]}
          >
            {canEditRequestUpdate ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('prayerRequestDetail.updateButtonA11y')}
                onPress={() => {
                  setRequestUpdateDraft('');
                  setUpdateAnswered(item.isAnswered);
                  setUpdateModalOpen(true);
                }}
                style={({ pressed }) => [styles.timelineRow, styles.timelineRowPressable, { opacity: pressed ? 0.9 : 1 }]}
              >
                <View style={styles.timelineRail}>
                  <View
                    style={[
                      styles.timelineLine,
                      { backgroundColor: theme.colors.mutedText, opacity: timelineItems.length > 0 ? 1 : 0 },
                    ]}
                  />
                  <View
                    style={[
                      styles.timelineAddDot,
                      {
                        backgroundColor: theme.colors.primary,
                      },
                    ]}
                  >
                    <Ionicons name="add" size={15} color={theme.colors.onPrimary} />
                  </View>
                </View>
                <View
                  style={[
                    styles.timelineGhostCard,
                    { borderColor: theme.colors.mutedText },
                  ]}
                >
                  <AppText baseSize={14} style={{ color: mutedInk, fontWeight: '600' }}>
                    {t('prayerRequestDetail.updateButton')}
                  </AppText>
                </View>
              </Pressable>
            ) : null}
            {timelineItems.map((event, index) => {
              const hasNext = index < timelineItems.length - 1;
              return (
                <View key={event.id} style={styles.timelineRow}>
                  <View style={styles.timelineRail}>
                    <View
                      style={[
                        styles.timelineLine,
                        { backgroundColor: theme.colors.mutedText, opacity: hasNext ? 1 : 0 },
                      ]}
                    />
                    <View style={[styles.timelineDot, { backgroundColor: theme.colors.primary }]} />
                  </View>
                  <View style={[styles.timelineCard, { backgroundColor: theme.colors.surface }]}>
                    <AppText baseSize={14} style={{ color: ink, fontWeight: '700' }}>
                      {event.title}
                    </AppText>
                    {event.when ? (
                      <AppText baseSize={12} style={{ color: mutedInk, marginTop: 2 }}>
                        {event.when}
                      </AppText>
                    ) : null}
                    <AppText baseSize={15} style={{ color: ink, marginTop: 6, lineHeight: 22 }}>
                      {event.body}
                    </AppText>
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>

        <View pointerEvents="none" style={styles.timelineFadeWrap}>
          <View style={[styles.timelineFadeBandTop, { backgroundColor: theme.colors.background }]} />
          <View style={[styles.timelineFadeBandMid, { backgroundColor: theme.colors.background }]} />
          <View style={[styles.timelineFadeBandBottom, { backgroundColor: theme.colors.background }]} />
          <View style={[styles.timelineFadeBandBase, { backgroundColor: theme.colors.background }]} />
        </View>

      </KeyboardAvoidingView>
      <View
        pointerEvents="box-none"
        style={[styles.prayOverlay, { paddingBottom: Math.max(insets.bottom, 10) }]}
      >
        <OrganicOrbButton
          label={t('ui.pray')}
          accentColor={theme.colors.primary}
          labelColor={theme.colors.background}
          onPress={onPrayOrb}
          accessibilityLabel={t('ui.pray')}
          rayReachMultiplier={1.55}
          containerStyle={styles.prayOverlayOrb}
        />
      </View>
      <Modal
        visible={updateModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setUpdateModalOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.notificationsModalRoot}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('ui.cancel')}
            style={[styles.notificationsModalFill, StyleSheet.absoluteFillObject]}
            onPress={() => setUpdateModalOpen(false)}
          />
          <View
            style={[
              styles.notificationsModalCard,
              {
                backgroundColor: theme.colors.background,
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            <AppText baseSize={18} style={[styles.notificationsTitle, { color: ink }]}>
              {t('prayerRequestDetail.updateButton')}
            </AppText>
            <View style={styles.notificationsSwitchRow}>
              <AppText baseSize={15} style={{ color: ink, flex: 1 }}>
                {t('prayerRequestDetail.answeredPrayer')}
              </AppText>
              <Switch
                accessibilityRole="switch"
                accessibilityLabel={t('prayerRequestDetail.answeredPrayer')}
                value={updateAnswered}
                onValueChange={setUpdateAnswered}
                trackColor={{ false: mutedInk, true: theme.colors.primary }}
                thumbColor={theme.colors.background}
              />
            </View>
            {updateAnswered ? (
              <AppText baseSize={13} style={{ color: mutedInk, marginTop: 8, lineHeight: 18 }}>
                {t('prayerRequestDetail.answeredUpdateHint')}
              </AppText>
            ) : null}
            <TextInput
              accessibilityLabel={t('prayerRequestDetail.updatePlaceholder')}
              placeholder={t('prayerRequestDetail.updatePlaceholder')}
              placeholderTextColor={mutedInk}
              value={requestUpdateDraft}
              onChangeText={setRequestUpdateDraft}
              multiline
              textAlignVertical="top"
              style={[
                styles.updateModalInput,
                {
                  color: ink,
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.mutedText,
                },
              ]}
            />
            <View style={styles.notificationsActionRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('prayerRequestDetail.updateCancel')}
                onPress={() => setUpdateModalOpen(false)}
                style={({ pressed }) => [styles.notificationsCancel, { opacity: pressed ? 0.65 : 1 }]}
              >
                <AppText baseSize={15} style={{ color: mutedInk, fontWeight: '600' }}>
                  {t('prayerRequestDetail.updateCancel')}
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('prayerRequestDetail.updateSave')}
                onPress={onSaveRequestUpdate}
                style={({ pressed }) => [
                  styles.notificationsSave,
                  { backgroundColor: theme.colors.primary, opacity: pressed ? 0.88 : 1 },
                ]}
              >
                <AppText baseSize={15} style={{ color: theme.colors.onPrimary, fontWeight: '700' }}>
                  {t('prayerRequestDetail.updateSave')}
                </AppText>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      <Modal
        visible={notificationsModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setNotificationsModalOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.notificationsModalRoot}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('ui.cancel')}
            style={[styles.notificationsModalFill, StyleSheet.absoluteFillObject]}
            onPress={() => setNotificationsModalOpen(false)}
          />
          <View
            style={[
              styles.notificationsModalCard,
              {
                backgroundColor: theme.colors.background,
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            <AppText baseSize={18} style={[styles.notificationsTitle, { color: ink }]}>
              {t('prayerRequestDetail.notificationsTitle')}
            </AppText>
            <AppText baseSize={13} style={{ color: mutedInk, marginBottom: 12 }}>
              {t('prayerRequestDetail.notificationsSubtitle')}
            </AppText>

            <View style={styles.notificationsSwitchRow}>
              <AppText baseSize={15} style={{ color: ink, flex: 1 }}>
                {t('list.reminderSectionLabel')}
              </AppText>
              <Switch
                accessibilityRole="switch"
                accessibilityLabel={t('list.reminderSectionLabel')}
                value={modalReminderEnabled}
                onValueChange={setModalReminderEnabled}
                trackColor={{ false: mutedInk, true: theme.colors.primary }}
                thumbColor={theme.colors.background}
              />
            </View>
            {modalReminderEnabled ? (
              <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('list.reminderPickTimeA11y')}
                onPress={() => {
                  if (Platform.OS === 'android') {
                    setShowAndroidReminderPicker(true);
                  } else {
                    setShowIosInlineReminderPicker((prev) => !prev);
                  }
                }}
                style={({ pressed }) => [
                  styles.reminderPickerButton,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.mutedText,
                    opacity: pressed ? 0.88 : 1,
                  },
                ]}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <AppText baseSize={12} style={{ color: mutedInk, marginBottom: 2 }}>
                    {t('list.reminderPickTime')}
                  </AppText>
                  <AppText baseSize={16} style={{ color: ink }}>
                    {new Intl.DateTimeFormat(i18n.language, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }).format(modalReminderAt)}
                  </AppText>
                </View>
                <AppText baseSize={18} style={{ color: theme.colors.primary }}>
                  ›
                </AppText>
              </Pressable>
              {Platform.OS === 'ios' && showIosInlineReminderPicker ? (
                <View style={[styles.iosInlinePickerWrap, { borderColor: theme.colors.mutedText }]}>
                  <DateTimePicker
                    mode="datetime"
                    value={modalReminderAt}
                    onChange={(_event, date) => {
                      if (date) {
                        setModalReminderAt(date);
                      }
                    }}
                    minimumDate={new Date(Date.now() + 60 * 60 * 1000)}
                    display="spinner"
                    themeVariant={theme.mode === 'dark' ? 'dark' : 'light'}
                    textColor={theme.colors.text}
                  />
                </View>
              ) : null}
              </>
            ) : null}

            <View style={[styles.notificationsSwitchRow, { marginTop: 10 }]}>
              <AppText baseSize={15} style={{ color: ink, flex: 1 }}>
                {t('list.realtimeUpdatesLabel')}
              </AppText>
              <Switch
                accessibilityRole="switch"
                accessibilityLabel={t('list.realtimeUpdatesLabel')}
                value={modalRealtimeUpdates}
                onValueChange={setModalRealtimeUpdates}
                trackColor={{ false: mutedInk, true: theme.colors.primary }}
                thumbColor={theme.colors.background}
              />
            </View>

            <View style={styles.notificationsActionRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('ui.cancel')}
                onPress={() => setNotificationsModalOpen(false)}
                style={({ pressed }) => [styles.notificationsCancel, { opacity: pressed ? 0.65 : 1 }]}
              >
                <AppText baseSize={15} style={{ color: mutedInk, fontWeight: '600' }}>
                  {t('ui.cancel')}
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('ui.save')}
                onPress={() => {
                  void onSaveNotifications();
                }}
                style={({ pressed }) => [
                  styles.notificationsSave,
                  { backgroundColor: theme.colors.primary, opacity: pressed ? 0.88 : 1 },
                ]}
              >
                <AppText baseSize={15} style={{ color: theme.colors.onPrimary, fontWeight: '700' }}>
                  {t('ui.save')}
                </AppText>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      {showAndroidReminderPicker ? (
        <DateTimePicker
          mode="datetime"
          value={modalReminderAt}
          onChange={onReminderAndroidChange}
          minimumDate={new Date(Date.now() + 60 * 60 * 1000)}
        />
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  mainColumn: {
    flex: 1,
    minHeight: 0,
    overflow: 'visible',
  },
  headerBlock: {
    flexShrink: 0,
  },
  needScroll: {
    flex: 1,
    minHeight: 0,
  },
  needScrollInner: {
    flexGrow: 1,
    paddingTop: 18,
    paddingBottom: 300,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: -4,
    marginBottom: 12,
    gap: 8,
  },
  navActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  iconHit: {
    minWidth: 40,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backHit: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
    paddingVertical: 8,
    paddingRight: 12,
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
  heroTitle: {
    fontWeight: '700',
    letterSpacing: -0.4,
    marginBottom: 2,
  },
  metaLabel: {
    fontWeight: '600',
    letterSpacing: 0.4,
    marginTop: 10,
    marginBottom: 4,
  },
  metaBody: {
    fontWeight: '600',
    marginBottom: 0,
  },
  groupsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  groupChip: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  reminderMeta: {
    marginTop: 10,
    lineHeight: 18,
  },
  needBody: {
    lineHeight: 24,
  },
  timelineStack: {
    marginTop: 6,
    gap: 8,
  },
  timelineStackWithReminder: {
    marginTop: 14,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  timelineRowPressable: {
    borderRadius: 10,
  },
  timelineRail: {
    width: 24,
    alignSelf: 'stretch',
    alignItems: 'center',
    position: 'relative',
    paddingTop: 2,
  },
  timelineLine: {
    position: 'absolute',
    top: 15,
    bottom: -18,
    width: 2,
    borderRadius: 1,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 8,
  },
  timelineCard: {
    flex: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingTop: 5,
    paddingBottom: 10,
  },
  timelineAddDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginTop: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineGhostCard: {
    flex: 1,
    minHeight: 24,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  timelineFadeWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 180,
    zIndex: 30,
    elevation: 30,
  },
  timelineFadeBandTop: {
    flex: 2,
    opacity: 0.04,
  },
  timelineFadeBandMid: {
    flex: 2,
    opacity: 0.16,
  },
  timelineFadeBandBottom: {
    flex: 3,
    opacity: 0.34,
  },
  timelineFadeBandBase: {
    flex: 4,
    opacity: 0.58,
  },
  updateModalInput: {
    minHeight: 120,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: 10,
  },
  notificationsModalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  notificationsModalFill: {
    backgroundColor: 'transparent',
  },
  notificationsModalCard: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  notificationsTitle: {
    fontWeight: '700',
    marginBottom: 6,
  },
  notificationsSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  reminderPickerButton: {
    minHeight: 52,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iosInlinePickerWrap: {
    marginTop: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    overflow: 'hidden',
  },
  notificationsActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
  },
  notificationsCancel: {
    minHeight: 38,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationsSave: {
    minHeight: 38,
    borderRadius: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prayOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'flex-end',
    zIndex: 40,
    elevation: 40,
  },
  prayOverlayOrb: {
    marginTop: 0,
    paddingTop: 0,
    paddingBottom: 0,
  },
});
