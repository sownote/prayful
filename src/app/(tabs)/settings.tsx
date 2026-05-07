import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppScreen } from '../../components/AppScreen';
import { AppText } from '../../components/AppText';
import { DailyPrayerReminderPanel } from '../../components/DailyPrayerReminderPanel';
import { ThemePickerSheet } from '../../components/ThemePreviewChip';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAppStore } from '../../hooks/useAppStore';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const profile = useAppStore((state) => state.userProfile);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const updateUserProfile = useAppStore((state) => state.updateUserProfile);
  const signOutUser = useAppStore((state) => state.signOutUser);
  const resetOnboarding = useAppStore((state) => state.resetOnboarding);
  const resetDailyPrayer = useAppStore((state) => state.resetDailyPrayer);
  const debugFullReset = useAppStore((state) => state.debugFullReset);

  const onSignOut = () => {
    Alert.alert('Sign out?', 'You can sign in again anytime to sync your data.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          signOutUser();
          router.replace('/auth/');
        },
      },
    ]);
  };

  const onTestOnboarding = () => {
    resetOnboarding();
    router.replace('/onboarding');
  };

  const onTestDailyBuilder = () => {
    resetDailyPrayer();
    router.replace('/builder');
  };

  const onFactoryReset = async () => {
    await debugFullReset();
  };

  const onDeleteDataPress = async () => {
    const mailto = 'mailto:support@yourdomain.com?subject=Account%20Deletion%20Request';
    const canOpen = await Linking.canOpenURL(mailto);
    if (!canOpen) {
      Alert.alert(
        'Delete data',
        'Email support@yourdomain.com from your account email to request deletion.'
      );
      return;
    }
    await Linking.openURL(mailto);
  };

  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const showThemeOnHome = profile.showThemePickerOnHome !== false;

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
        contentContainerStyle={[styles.stack, { paddingBottom: 28 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <AppText baseSize={30} style={styles.title}>
          {t('settingsPage.title')}
        </AppText>

        {!isAuthenticated ? (
          <View
            style={[
              styles.signInBanner,
              {
                borderColor: theme.colors.primary,
                backgroundColor: theme.colors.primary + '14',
              },
            ]}
          >
            <AppText baseSize={15} style={[styles.signInBannerText, { color: theme.colors.text }]}>
              {t('settingsPage.signInBannerBody')}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('settingsPage.signInBannerCta')}
              onPress={() => router.push('/auth/')}
              style={({ pressed }) => [
                styles.signInBannerButton,
                {
                  backgroundColor: theme.colors.primary,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <AppText baseSize={16} style={[styles.buttonText, { color: theme.colors.onPrimary }]}>
                {t('settingsPage.signInBannerCta')}
              </AppText>
            </Pressable>
          </View>
        ) : null}

        <DailyPrayerReminderPanel />

        <View style={styles.testingSection}>
          <AppText baseSize={20} style={styles.sectionTitle}>
            {t('settingsPage.themeSectionTitle')}
          </AppText>
          <View style={styles.switchRow}>
            <View style={styles.switchTextCol}>
              <AppText baseSize={16} style={{ color: theme.colors.text, fontWeight: '600' }}>
                {t('settingsPage.themeIconShowLabel')}
              </AppText>
              <AppText baseSize={13} tone="muted" style={styles.previewHint}>
                {t('settingsPage.themeIconShowHint')}
              </AppText>
            </View>
            <View style={styles.switchControl}>
              <Switch
                accessibilityRole="switch"
                accessibilityLabel={t('settingsPage.themeIconShowLabel')}
                value={showThemeOnHome}
                onValueChange={(v) => updateUserProfile({ showThemePickerOnHome: v })}
                trackColor={{ false: theme.colors.mutedText, true: theme.colors.primary }}
                thumbColor={theme.colors.background}
              />
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('settingsPage.changeThemeA11y')}
            onPress={() => setThemePickerOpen(true)}
            style={({ pressed }) => [
              styles.themeButton,
              {
                backgroundColor: theme.colors.primary,
                opacity: pressed ? 0.88 : 1,
              },
            ]}
          >
            <AppText baseSize={16} style={[styles.buttonText, { color: theme.colors.onPrimary }]}>
              {t('settingsPage.changeThemeButton')}
            </AppText>
          </Pressable>
        </View>

        <View style={styles.testingSection}>
          <AppText baseSize={20} style={styles.sectionTitle}>
            Premium
          </AppText>
          <AppText baseSize={14} tone="muted">
            Status: {profile.isPremium ? 'Active' : 'Free'}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open premium paywall"
            onPress={() => router.push('/paywall')}
            style={[styles.button, { backgroundColor: theme.colors.primary }]}
          >
            <AppText baseSize={16} style={[styles.buttonText, { color: theme.colors.onPrimary }]}>
              Manage Premium
            </AppText>
          </Pressable>
        </View>

        {isAuthenticated ? (
          <View style={styles.testingSection}>
            <AppText baseSize={20} style={styles.sectionTitle}>
              Account
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign out"
              onPress={onSignOut}
              style={({ pressed }) => [
                styles.signOutButton,
                {
                  borderColor: theme.colors.mutedText,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <AppText baseSize={16} style={[styles.signOutText, { color: theme.colors.text }]}>
                Sign out
              </AppText>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.testingSection}>
          <AppText baseSize={20} style={styles.sectionTitle}>
            Legal & Compliance
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open legal and compliance"
            onPress={() => router.push('/legal')}
            style={({ pressed }) => [styles.debugButton, { opacity: pressed ? 0.55 : 1 }]}
          >
            <AppText baseSize={16} tone="primary" style={styles.debugText}>
              Open Legal Documents
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete account and data"
            onPress={() => {
              void onDeleteDataPress();
            }}
            style={({ pressed }) => [styles.debugButton, { opacity: pressed ? 0.55 : 1 }]}
          >
            <AppText baseSize={16} tone="primary" style={styles.debugText}>
              Delete Data
            </AppText>
          </Pressable>
        </View>

        <View style={styles.testingSection}>
          <AppText baseSize={20} style={styles.sectionTitle}>
            Testing Tools
          </AppText>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Test Onboarding"
            onPress={onTestOnboarding}
            style={({ pressed }) => [styles.debugButton, { opacity: pressed ? 0.55 : 1 }]}
          >
            <AppText baseSize={16} tone="primary" style={styles.debugText}>
              Test Onboarding
            </AppText>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Test Daily Builder"
            onPress={onTestDailyBuilder}
            style={({ pressed }) => [styles.debugButton, { opacity: pressed ? 0.55 : 1 }]}
          >
            <AppText baseSize={16} tone="primary" style={styles.debugText}>
              Test Daily Builder
            </AppText>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Factory Reset"
            onPress={onFactoryReset}
            style={({ pressed }) => [styles.debugButton, { opacity: pressed ? 0.55 : 1 }]}
          >
            <AppText baseSize={16} tone="primary" style={styles.debugText}>
              Factory Reset
            </AppText>
          </Pressable>
        </View>
      </ScrollView>
      <ThemePickerSheet
        visible={themePickerOpen}
        onRequestClose={() => setThemePickerOpen(false)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 24,
    paddingBottom: 0,
  },
  scroll: {
    flex: 1,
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
    gap: 18,
  },
  title: {
    fontWeight: '700',
  },
  signInBanner: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  signInBannerText: {
    lineHeight: 22,
  },
  signInBannerButton: {
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    alignSelf: 'flex-start',
  },
  button: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    alignSelf: 'flex-start',
  },
  buttonText: {
    fontWeight: '600',
  },
  testingSection: {
    marginTop: 14,
    gap: 8,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: 6,
  },
  debugButton: {
    minHeight: 36,
    justifyContent: 'center',
  },
  debugText: {
    opacity: 0.76,
  },
  previewHint: {
    opacity: 0.72,
    lineHeight: 20,
    marginTop: 4,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  switchTextCol: {
    flex: 1,
    minWidth: 0,
  },
  switchControl: {
    flexShrink: 0,
  },
  themeButton: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  signOutButton: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    alignSelf: 'flex-start',
  },
  signOutText: {
    fontWeight: '600',
  },
});
