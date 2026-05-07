import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import i18n from '../i18n';
import type { PrayerListItem } from '../types';

const ANDROID_CHANNEL_ID = 'prayer-request-reminders';

async function ensureAndroidChannelAsync(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: i18n.t('list.prayerRequestReminderChannel'),
    importance: Notifications.AndroidImportance.HIGH,
  });
}

export async function cancelPrayerRequestReminder(
  existingId: string | null | undefined
): Promise<void> {
  if (!existingId) {
    return;
  }
  try {
    await Notifications.cancelScheduledNotificationAsync(existingId);
  } catch {
    /* stale id */
  }
}

/** Fire time for the local notification, or null if no reminder applies. */
export function getPrayerReminderFireDate(item: PrayerListItem): Date | null {
  if (
    !item.prayerReminderEnabled ||
    !item.prayerReminderAt ||
    item.isDeleted ||
    item.isAnswered
  ) {
    return null;
  }
  const at = new Date(item.prayerReminderAt);
  if (Number.isNaN(at.getTime())) {
    return null;
  }
  return at;
}

export type PrayerRequestReminderScheduleResult = {
  notificationId: string | null;
  permissionDenied: boolean;
  skippedPast: boolean;
};

/**
 * Cancels any existing scheduled notification for this request, then schedules a one-shot
 * reminder at (event time − offset) when enabled. Web skips scheduling.
 */
export async function reschedulePrayerRequestReminder(
  item: PrayerListItem
): Promise<PrayerRequestReminderScheduleResult> {
  await cancelPrayerRequestReminder(item.prayerReminderNotificationId);

  if (Platform.OS === 'web') {
    return { notificationId: null, permissionDenied: false, skippedPast: false };
  }

  const fireAt = getPrayerReminderFireDate(item);
  if (!fireAt) {
    return { notificationId: null, permissionDenied: false, skippedPast: false };
  }

  const now = Date.now();
  if (fireAt.getTime() <= now) {
    return { notificationId: null, permissionDenied: false, skippedPast: true };
  }

  await ensureAndroidChannelAsync();

  const existingPerm = await Notifications.getPermissionsAsync();
  let status = existingPerm.status;
  if (status !== 'granted') {
    const req = await Notifications.requestPermissionsAsync();
    status = req.status;
  }
  if (status !== 'granted') {
    return { notificationId: null, permissionDenied: true, skippedPast: false };
  }

  const trigger: Notifications.DateTriggerInput = {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date: fireAt,
  };
  if (Platform.OS === 'android') {
    trigger.channelId = ANDROID_CHANNEL_ID;
  }

  const name = item.targetName.trim();
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: i18n.t('list.reminderNotificationTitle', {
        name: name || i18n.t('list.reminderFallbackName'),
      }),
      body: i18n.t('list.reminderNotificationBody'),
      data: {
        prayerRequestId: item.id,
        type: 'prayer-request-reminder',
      },
    },
    trigger,
  });

  return { notificationId: id, permissionDenied: false, skippedPast: false };
}
