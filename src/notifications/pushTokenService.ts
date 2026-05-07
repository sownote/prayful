import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { env } from '../config/env';

export type PushRegistrationResult = {
  token: string | null;
  permissionDenied: boolean;
};

function getProjectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId;
}

export async function registerForRemotePushAsync(): Promise<PushRegistrationResult> {
  const settings = await Notifications.getPermissionsAsync();
  let finalStatus = settings.status;
  if (finalStatus !== 'granted') {
    const request = await Notifications.requestPermissionsAsync();
    finalStatus = request.status;
  }
  if (finalStatus !== 'granted') {
    return { token: null, permissionDenied: true };
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const token = await Notifications.getExpoPushTokenAsync({ projectId: getProjectId() });
  return { token: token.data, permissionDenied: false };
}

/**
 * Placeholder backend registration call.
 */
export async function syncPushTokenToBackend(input: {
  authSessionToken: string;
  expoPushToken: string;
  platform: 'ios' | 'android' | 'web';
}) {
  if (!env.apiBaseUrl) {
    return;
  }
  await fetch(`${env.apiBaseUrl}/push/register`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${input.authSessionToken}`,
    },
    body: JSON.stringify({
      expoPushToken: input.expoPushToken,
      platform: input.platform,
    }),
  }).catch(() => {
    return;
  });
}
