import { useEffect } from 'react';
import { AppState, Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { I18nextProvider } from 'react-i18next';
import { Redirect, Slot, useSegments } from 'expo-router';

import { configurePrayerNotificationBehavior } from '../logic/prayerReminderNotifications';
import { registerForRemotePushAsync, syncPushTokenToBackend } from '../notifications/pushTokenService';
import { initializeBilling } from '../paywall/billingService';
import { AppScreen } from '../components/AppScreen';
import { useAppStore } from '../hooks/useAppStore';
import i18n from '../i18n';
import { ThemeProvider } from '../theme/ThemeProvider';

configurePrayerNotificationBehavior();

/** When daily reminder is on, first transition to background hides reminder panel from home until toggled again. */
function DailyReminderBackgroundObserver() {
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'background') {
        useAppStore.getState().noteDailyReminderAppBackgrounded();
      }
    });
    return () => sub.remove();
  }, []);
  return null;
}

function RootGuard() {
  const hasHydrated = useAppStore((state) => state._hasHydrated);
  const userId = useAppStore((state) => state.userProfile.id);
  const hasCompletedOnboarding = useAppStore((state) => state.hasCompletedOnboarding);
  const authDeferred = useAppStore((state) => state.authDeferred);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const authSessionToken = useAppStore((state) => state.authSessionToken);
  const lastPrayerGeneratedAt = useAppStore((state) => state.lastPrayerGeneratedAt);
  const segments = useSegments();

  const currentDate = new Date().toISOString().split('T')[0];
  const firstSegment = segments[0];
  const onPaywallRoute = segments.includes('paywall');

  useEffect(() => {
    if (!isAuthenticated || !authSessionToken) {
      return;
    }
    void (async () => {
      const result = await registerForRemotePushAsync();
      if (!result.token) {
        return;
      }
      await syncPushTokenToBackend({
        authSessionToken,
        expoPushToken: result.token,
        platform: Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web',
      });
      await initializeBilling(userId);
    })();
  }, [isAuthenticated, authSessionToken, userId]);

  useEffect(() => {
    if (!isAuthenticated || !authSessionToken) {
      return;
    }
    void useAppStore.getState().hydratePrayerDataFromRemote();
  }, [isAuthenticated, authSessionToken]);

  if (!hasHydrated) {
    return <AppScreen />;
  }

  if (!hasCompletedOnboarding && firstSegment !== 'onboarding') {
    return <Redirect href="/onboarding" />;
  }

  if (hasCompletedOnboarding && !isAuthenticated && !authDeferred && firstSegment !== 'auth') {
    return <Redirect href="/auth/" />;
  }

  const canUseApp = isAuthenticated || authDeferred;

  if (
    hasCompletedOnboarding &&
    canUseApp &&
    !authDeferred &&
    lastPrayerGeneratedAt !== currentDate &&
    firstSegment !== 'builder' &&
    !onPaywallRoute
  ) {
    return <Redirect href="/builder" />;
  }

  // Do not redirect away from `builder` here: after submit, `lastPrayerGeneratedAt` updates while
  // the segment is still `builder`. Swapping `<Slot />` for `<Redirect />` unmounts the navigator
  // and breaks `router.replace('/prayer')` from the builder (unhandled REPLACE in dev).
  if (
    hasCompletedOnboarding &&
    canUseApp &&
    lastPrayerGeneratedAt === currentDate &&
    firstSegment !== '(tabs)' &&
    firstSegment !== 'builder' &&
    firstSegment !== 'prayer' &&
    firstSegment !== 'auth' &&
    !onPaywallRoute
  ) {
    return <Redirect href="/(tabs)" />;
  }

  return <Slot />;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <I18nextProvider i18n={i18n}>
        <ThemeProvider>
          <View style={{ flex: 1 }}>
            <DailyReminderBackgroundObserver />
            <RootGuard />
          </View>
        </ThemeProvider>
      </I18nextProvider>
    </GestureHandlerRootView>
  );
}
