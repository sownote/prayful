import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppScreen } from '../../components/AppScreen';
import { AppText } from '../../components/AppText';
import { SignInRequiredModal } from '../../components/SignInRequiredModal';
import { useAppStore } from '../../hooks/useAppStore';
import { useAppTheme } from '../../hooks/useAppTheme';

export default function PublicPrayerScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const prayerList = useAppStore((state) => state.prayerList);
  const [signInModalOpen, setSignInModalOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setSignInModalOpen(true);
    }
  }, [isAuthenticated]);

  const publicRequests = useMemo(
    () =>
      prayerList
        .filter((item) => !item.isDeleted && !item.isAnswered && item.isPublic)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [prayerList]
  );

  const ink = theme.colors.text;
  const mutedInk = theme.colors.mutedText;
  const surface = theme.colors.surface;

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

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
      </View>

      <AppText baseSize={26} style={[styles.pageTitle, { color: ink }]} numberOfLines={2}>
        {t('home.sections.publicPrayerRequest')}
      </AppText>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.listStack, { paddingBottom: 32 + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator
      >
        {publicRequests.length === 0 ? (
          <AppText baseSize={15} style={{ color: mutedInk }}>
            {t('home.publicRequestsEmpty')}
          </AppText>
        ) : (
          publicRequests.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={item.targetName}
              onPress={() => router.push(`/prayer-request/${item.id}`)}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: surface,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <View style={styles.rowText}>
                <AppText baseSize={17} style={{ color: ink, fontWeight: '700' }} numberOfLines={1}>
                  {item.targetName}
                </AppText>
                <AppText baseSize={14} style={{ color: mutedInk }} numberOfLines={2}>
                  {item.requestDetails}
                </AppText>
              </View>
              <AppText baseSize={22} style={{ color: theme.colors.primary }}>
                ›
              </AppText>
            </Pressable>
          ))
        )}
      </ScrollView>
      <SignInRequiredModal
        visible={signInModalOpen}
        message={t('authGate.bodyViewPublic')}
        onClose={() => {
          setSignInModalOpen(false);
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace('/(tabs)');
          }
        }}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingBottom: 12,
  },
  navRow: {
    marginBottom: 8,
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
  pageTitle: {
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 16,
  },
  scroll: {
    flex: 1,
  },
  listStack: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowText: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
});
