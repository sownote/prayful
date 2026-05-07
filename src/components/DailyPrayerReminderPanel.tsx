import { useCallback, useMemo, useState } from 'react';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Alert, Modal, Platform, Pressable, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppText } from './AppText';
import { useAppStore } from '../hooks/useAppStore';
import { useAppTheme } from '../hooks/useAppTheme';
import { useEntitlements } from '../paywall/useEntitlements';

type DailyPrayerReminderPanelProps = {
  /** Home-only: when reminder is off, show “Set Reminder & Apps” heading and helper copy */
  homeIntro?: boolean;
};

export function DailyPrayerReminderPanel({ homeIntro = false }: DailyPrayerReminderPanelProps) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const dailyPrayerReminderEnabled = useAppStore((state) => state.dailyPrayerReminderEnabled);
  const dailyPrayerReminderHour = useAppStore((state) => state.dailyPrayerReminderHour);
  const dailyPrayerReminderMinute = useAppStore((state) => state.dailyPrayerReminderMinute);
  const pauseDistractingAppsEnabled = useAppStore(
    (state) => state.pauseDistractingAppsDuringPrayer
  );
  const setDailyPrayerReminderEnabled = useAppStore((state) => state.setDailyPrayerReminderEnabled);
  const setDailyPrayerReminderTime = useAppStore((state) => state.setDailyPrayerReminderTime);
  const setPauseDistractingAppsDuringPrayer = useAppStore(
    (state) => state.setPauseDistractingAppsDuringPrayer
  );

  const [showAndroidTimePicker, setShowAndroidTimePicker] = useState(false);
  const [showIosTimePicker, setShowIosTimePicker] = useState(false);
  const [reminderToggleBusy, setReminderToggleBusy] = useState(false);
  const { hasEntitlement } = useEntitlements();

  const ink = theme.colors.text;
  const mutedInk = theme.colors.mutedText;
  const tileInk = theme.colors.background;
  const brand = theme.colors.primary;

  const reminderTimeFormatted = useMemo(() => {
    const d = new Date();
    d.setHours(dailyPrayerReminderHour, dailyPrayerReminderMinute, 0, 0);
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }, [dailyPrayerReminderHour, dailyPrayerReminderMinute]);

  const reminderTimeValue = useMemo(() => {
    const d = new Date();
    d.setHours(dailyPrayerReminderHour, dailyPrayerReminderMinute, 0, 0);
    return d;
  }, [dailyPrayerReminderHour, dailyPrayerReminderMinute]);

  const onReminderToggle = useCallback(
    async (value: boolean) => {
      setReminderToggleBusy(true);
      const result = await setDailyPrayerReminderEnabled(value);
      setReminderToggleBusy(false);
      if (result.permissionDenied) {
        Alert.alert(t('home.reminderPermissionTitle'), t('home.reminderPermissionBody'));
      }
    },
    [setDailyPrayerReminderEnabled, t]
  );

  const onReminderTimeChange = useCallback(
    async (_event: unknown, date?: Date) => {
      if (!date) {
        return;
      }
      const result = await setDailyPrayerReminderTime(date.getHours(), date.getMinutes());
      if (result.permissionDenied) {
        Alert.alert(t('home.reminderPermissionTitle'), t('home.reminderPermissionBody'));
      }
    },
    [setDailyPrayerReminderTime, t]
  );

  const onAndroidTimeChange = useCallback(
    (event: { type: string }, date?: Date) => {
      if (Platform.OS === 'android') {
        setShowAndroidTimePicker(false);
      }
      if (event.type === 'dismissed' || !date) {
        return;
      }
      void onReminderTimeChange(event, date);
    },
    [onReminderTimeChange]
  );

  const iosSpinnerPickerProps = useMemo(
    () => ({
      accentColor: brand,
      textColor: brand,
      themeVariant: theme.mode === 'dark' ? ('dark' as const) : ('light' as const),
    }),
    [brand, theme.mode]
  );

  const openNativeTimePicker = () => {
    if (Platform.OS === 'android') {
      setShowAndroidTimePicker(true);
    } else if (Platform.OS === 'ios') {
      setShowIosTimePicker(true);
    }
  };

  const onTogglePauseApps = useCallback(
    (enabled: boolean) => {
      if (enabled && !hasEntitlement('premium.focus.pauseDistractingApps')) {
        Alert.alert('Premium feature', 'Upgrade to unlock pause distracting apps integrations.');
        return;
      }
      setPauseDistractingAppsDuringPrayer(enabled);
    },
    [hasEntitlement, setPauseDistractingAppsDuringPrayer]
  );

  const showHomeHeading = homeIntro && !dailyPrayerReminderEnabled;
  const reminderToggleRowTitle = showHomeHeading
    ? t('home.reminderToggleRowLabel')
    : t('home.sections.reminderLock');

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.rowTextCol}>
          <AppText
            baseSize={13}
            style={[styles.sectionTitle, styles.sectionTitleFlex, { color: ink }]}
          >
            {reminderToggleRowTitle.toUpperCase()}
          </AppText>
        </View>
        <View style={styles.rowSwitchRight}>
          <Switch
            accessibilityRole="switch"
            accessibilityLabel={t('home.reminderToggleA11y')}
            accessibilityState={{ checked: dailyPrayerReminderEnabled, disabled: reminderToggleBusy }}
            value={dailyPrayerReminderEnabled}
            disabled={reminderToggleBusy}
            onValueChange={onReminderToggle}
            trackColor={{ false: mutedInk, true: brand }}
            thumbColor={tileInk}
          />
        </View>
      </View>

      {dailyPrayerReminderEnabled && (
        <>
          {Platform.OS === 'web' ? (
            <AppText baseSize={14} style={{ color: mutedInk }}>
              {t('home.reminderWebHint')}
            </AppText>
          ) : (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.reminderChangeTimeA11y')}
                onPress={openNativeTimePicker}
                style={({ pressed }) => [styles.reminderTimeRow, { opacity: pressed ? 0.75 : 1 }]}
              >
                <AppText baseSize={14} style={{ color: ink }}>
                  {t('home.reminderTimeLabel')}
                </AppText>
                <AppText baseSize={16} style={{ color: brand, fontWeight: '600' }}>
                  {reminderTimeFormatted}
                </AppText>
              </Pressable>
              {Platform.OS === 'android' && showAndroidTimePicker ? (
                <DateTimePicker
                  value={reminderTimeValue}
                  mode="time"
                  display="default"
                  onChange={onAndroidTimeChange}
                  positiveButton={{ label: t('ui.done'), textColor: brand }}
                  negativeButton={{ label: t('ui.cancel'), textColor: mutedInk }}
                />
              ) : null}
              {Platform.OS === 'ios' ? (
                <Modal
                  animationType="fade"
                  transparent
                  visible={showIosTimePicker}
                  onRequestClose={() => setShowIosTimePicker(false)}
                >
                  <View style={styles.iosModalRoot}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('ui.cancel')}
                      onPress={() => setShowIosTimePicker(false)}
                      style={[styles.iosModalBackdrop, StyleSheet.absoluteFillObject]}
                    />
                    <View
                      style={[
                        styles.iosModalSheet,
                        {
                          backgroundColor: theme.colors.background,
                          paddingBottom: Math.max(insets.bottom, 16),
                        },
                      ]}
                    >
                      <DateTimePicker
                        value={reminderTimeValue}
                        mode="time"
                        display="spinner"
                        onChange={onReminderTimeChange}
                        {...iosSpinnerPickerProps}
                      />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t('ui.done')}
                        onPress={() => setShowIosTimePicker(false)}
                        style={styles.iosModalDone}
                      >
                        <AppText baseSize={17} style={{ color: brand, fontWeight: '600' }}>
                          {t('ui.done')}
                        </AppText>
                      </Pressable>
                    </View>
                  </View>
                </Modal>
              ) : null}
            </>
          )}
        </>
      )}
      <View style={styles.pauseAppsRow}>
        <View style={styles.rowTextCol}>
          <AppText baseSize={14} style={[styles.pauseAppsText, { color: mutedInk }]}>
            {t('home.reminderLockAppsHint')}
          </AppText>
        </View>
        <View style={styles.rowSwitchRight}>
          <Switch
            accessibilityRole="switch"
            accessibilityLabel={t('home.pauseAppsToggleA11y')}
            accessibilityState={{ checked: pauseDistractingAppsEnabled }}
            value={pauseDistractingAppsEnabled}
            onValueChange={onTogglePauseApps}
            trackColor={{ false: mutedInk, true: brand }}
            thumbColor={tileInk}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 14,
    width: '100%',
    alignSelf: 'stretch',
  },
  homeIntroHeading: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  homeIntroHelper: {
    lineHeight: 22,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    width: '100%',
  },
  sectionTitle: {
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  sectionTitleFlex: {
    flex: 1,
  },
  pauseAppsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    width: '100%',
  },
  rowTextCol: {
    flex: 1,
    minWidth: 0,
  },
  pauseAppsText: {
    flex: 1,
    minWidth: 0,
    lineHeight: 20,
  },
  /** Native Switch is wider than 56pt on some platforms; fixed width clipped the thumb. */
  rowSwitchRight: {
    flexShrink: 0,
    alignSelf: 'center',
    justifyContent: 'center',
  },
  reminderTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  iosModalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  iosModalBackdrop: {
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  iosModalSheet: {
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    paddingTop: 8,
    paddingHorizontal: 16,
  },
  iosModalDone: {
    alignSelf: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    marginTop: 4,
  },
});
