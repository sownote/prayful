import type { DailyTriggerInput } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import i18n from '../i18n';

const ANDROID_CHANNEL_ID = 'daily-prayer';

let handlerConfigured = false;

export function configurePrayerNotificationBehavior(): void {
  if (handlerConfigured) {
    return;
  }
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureAndroidChannelAsync(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: i18n.t('home.reminderNotificationChannel'),
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

export type DailyPrayerReminderRescheduleResult = {
  notificationId: string | null;
  permissionDenied: boolean;
};

/**
 * Cancels `existingId` when present, then schedules a daily trigger when `enabled` (native only).
 */
export async function rescheduleDailyPrayerReminder(config: {
  enabled: boolean;
  hour: number;
  minute: number;
  existingId: string | null;
}): Promise<DailyPrayerReminderRescheduleResult> {
  const { enabled, hour, minute, existingId } = config;

  if (existingId) {
    try {
      await Notifications.cancelScheduledNotificationAsync(existingId);
    } catch {
      /* stale id */
    }
  }

  if (!enabled || Platform.OS === 'web') {
    return { notificationId: null, permissionDenied: false };
  }

  await ensureAndroidChannelAsync();

  const existingPerm = await Notifications.getPermissionsAsync();
  let status = existingPerm.status;
  if (status !== 'granted') {
    const req = await Notifications.requestPermissionsAsync();
    status = req.status;
  }
  if (status !== 'granted') {
    return { notificationId: null, permissionDenied: true };
  }

  const trigger: DailyTriggerInput = {
    type: Notifications.SchedulableTriggerInputTypes.DAILY,
    hour,
    minute,
  };
  if (Platform.OS === 'android') {
    trigger.channelId = ANDROID_CHANNEL_ID;
  }

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: i18n.t('home.reminderNotificationTitle'),
      body: i18n.t('home.reminderNotificationBody'),
    },
    trigger,
  });

  return { notificationId: id, permissionDenied: false };
}
