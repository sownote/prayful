import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppScreen } from '../../components/AppScreen';
import { AppText } from '../../components/AppText';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAppStore } from '../../hooks/useAppStore';

function formatPrayerDate(dateIso: string): string {
  try {
    const d = new Date(dateIso.includes('T') ? dateIso : `${dateIso}T12:00:00`);
    return d.toLocaleDateString(undefined, { dateStyle: 'medium' });
  } catch {
    return dateIso;
  }
}

export default function SavedPrayersScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const dailyPrayers = useAppStore((state) => state.dailyPrayers);
  const togglePrayerSaved = useAppStore((state) => state.togglePrayerSaved);

  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const saved = useMemo(
    () =>
      [...dailyPrayers]
        .filter((p) => p.isSaved)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [dailyPrayers]
  );

  const ink = theme.colors.text;
  const mutedInk = theme.colors.mutedText;
  const surface = theme.colors.surface;

  const exitSelecting = useCallback(() => {
    setSelecting(false);
    setSelectedIds([]);
  }, []);

  useEffect(() => {
    if (!selecting) {
      return;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      exitSelecting();
      return true;
    });
    return () => sub.remove();
  }, [selecting, exitSelecting]);

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const confirmRemoveSelected = () => {
    const n = selectedIds.length;
    if (n === 0) {
      return;
    }
    Alert.alert(
      t('home.removePrayersBulkTitle', { count: n }),
      t('home.removePrayersBulkMessage'),
      [
        { text: t('ui.cancel'), style: 'cancel' },
        {
          text: t('home.removePrayersBulkConfirm'),
          style: 'destructive',
          onPress: () => {
            selectedIds.forEach((id) => togglePrayerSaved(id, false));
            exitSelecting();
          },
        },
      ]
    );
  };

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  return (
    <AppScreen style={[styles.screen, { paddingHorizontal: 24 }]}>
      <View
        style={[
          styles.navRow,
          selecting && styles.navRowSelectMode,
          { paddingTop: Math.max(insets.top, 12) },
        ]}
      >
        {!selecting ? (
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
        ) : null}

        {saved.length > 0 ? (
          !selecting ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.savedPrayersManageA11y')}
              hitSlop={12}
              onPress={() => setSelecting(true)}
              style={({ pressed }) => [styles.navIconHit, { opacity: pressed ? 0.65 : 1 }]}
            >
              <Ionicons name="trash-outline" size={24} color={theme.colors.primary} />
            </Pressable>
          ) : (
            <View style={styles.navActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('ui.cancel')}
                hitSlop={10}
                onPress={exitSelecting}
                style={({ pressed }) => [styles.navTextHit, { opacity: pressed ? 0.65 : 1 }]}
              >
                <AppText baseSize={16} tone="primary" style={styles.navActionText}>
                  {t('ui.cancel')}
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.removePrayersBulkA11y')}
                hitSlop={10}
                disabled={selectedIds.length === 0}
                onPress={confirmRemoveSelected}
                style={({ pressed }) => [
                  styles.navTextHit,
                  {
                    opacity: selectedIds.length === 0 ? 0.35 : pressed ? 0.65 : 1,
                  },
                ]}
              >
                <AppText
                  baseSize={16}
                  tone="primary"
                  style={[styles.navActionText, styles.navActionBold]}
                >
                  {selectedIds.length === 0
                    ? t('home.removePrayersBulkActionIdle')
                    : t('home.removePrayersBulkAction', { count: selectedIds.length })}
                </AppText>
              </Pressable>
            </View>
          )
        ) : (
          <View style={styles.navIconPlaceholder} />
        )}
      </View>

      <AppText baseSize={26} style={[styles.pageTitle, { color: ink }]} numberOfLines={2}>
        {t('home.savedPrayersTitle')}
      </AppText>

      {selecting ? (
        <AppText baseSize={13} style={[styles.selectingBanner, { color: mutedInk }]}>
          {t('home.savedPrayersSelectingHint')}
        </AppText>
      ) : null}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.listStack, { paddingBottom: 32 + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator
      >
        {saved.length === 0 ? (
          <AppText baseSize={15} style={{ color: mutedInk }}>
            {t('home.savedPrayersEmpty')}
          </AppText>
        ) : (
          <>
            {saved.map((item) => {
              const checked = selectedSet.has(item.id);
              const body = (
                <>
                  {selecting ? (
                    <Ionicons
                      name={checked ? 'checkbox' : 'square-outline'}
                      size={24}
                      color={checked ? theme.colors.primary : mutedInk}
                      style={styles.rowCheckbox}
                    />
                  ) : null}
                  <View style={styles.rowText}>
                    <AppText baseSize={17} style={{ color: ink, fontWeight: '700' }} numberOfLines={1}>
                      {formatPrayerDate(item.date)}
                    </AppText>
                    <AppText baseSize={14} style={{ color: mutedInk }} numberOfLines={2}>
                      {item.feeling}
                    </AppText>
                  </View>
                  {!selecting ? (
                    <AppText baseSize={22} style={{ color: theme.colors.primary }}>
                      ›
                    </AppText>
                  ) : null}
                </>
              );
              const rowStyle = [
                styles.row,
                {
                  backgroundColor: surface,
                },
              ];
              return selecting ? (
                <Pressable
                  key={item.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                  onPress={() => toggleId(item.id)}
                  style={({ pressed }) => [...rowStyle, { opacity: pressed ? 0.88 : 1 }]}
                >
                  {body}
                </Pressable>
              ) : (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={item.feeling}
                  onPress={() =>
                    router.push(`/prayer?id=${encodeURIComponent(item.id)}&entry=saved`)
                  }
                  style={({ pressed }) => [...rowStyle, { opacity: pressed ? 0.88 : 1 }]}
                >
                  {body}
                </Pressable>
              );
            })}
            {!selecting ? (
              <AppText baseSize={13} style={[styles.footerHint, { color: mutedInk }]}>
                {t('home.savedPrayersRemoveHint')}
              </AppText>
            ) : null}
          </>
        )}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingBottom: 12,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 12,
  },
  navRowSelectMode: {
    justifyContent: 'flex-end',
  },
  navActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  navIconHit: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navIconPlaceholder: {
    minWidth: 44,
    minHeight: 44,
  },
  navTextHit: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  navActionText: {
    fontWeight: '600',
  },
  navActionBold: {
    fontWeight: '700',
  },
  backHit: {
    flexDirection: 'row',
    alignItems: 'center',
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
    marginBottom: 8,
  },
  selectingBanner: {
    marginBottom: 12,
    lineHeight: 18,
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
  rowCheckbox: {
    marginTop: 2,
  },
  footerHint: {
    lineHeight: 20,
    marginTop: 4,
  },
});
