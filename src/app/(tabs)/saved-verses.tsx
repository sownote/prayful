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
import { collectVersesFromPrayer } from '../../logic/collectVersesFromPrayer';
import { verseKeyForScripture } from '../../logic/verseKey';
import type { Scripture } from '../../types';

export default function SavedVersesScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const dailyPrayers = useAppStore((state) => state.dailyPrayers);
  const standalonePinnedVerses = useAppStore((state) => state.standalonePinnedVerses);
  const hiddenSavedVerseKeys = useAppStore((state) => state.hiddenSavedVerseKeys);
  const hideVerseFromSavedList = useAppStore((state) => state.hideVerseFromSavedList);

  const [selecting, setSelecting] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  const verses = useMemo(() => {
    const saved = dailyPrayers.filter((p) => p.isSaved);
    const hidden = new Set(hiddenSavedVerseKeys);
    const seen = new Set<string>();
    const list: Scripture[] = [];
    for (const p of saved) {
      for (const v of collectVersesFromPrayer(p)) {
        const key = verseKeyForScripture(v);
        if (hidden.has(key) || seen.has(key)) {
          continue;
        }
        seen.add(key);
        list.push(v);
      }
    }
    for (const v of standalonePinnedVerses) {
      const key = verseKeyForScripture(v);
      if (hidden.has(key) || seen.has(key)) {
        continue;
      }
      seen.add(key);
      list.push(v);
    }
    return list.sort((a, b) => {
      const ra = a.reference || 'ZZZ';
      const rb = b.reference || 'ZZZ';
      return ra.localeCompare(rb, undefined, { sensitivity: 'base' });
    });
  }, [dailyPrayers, hiddenSavedVerseKeys, standalonePinnedVerses]);

  const ink = theme.colors.text;
  const mutedInk = theme.colors.mutedText;
  const surface = theme.colors.surface;

  const exitSelecting = useCallback(() => {
    setSelecting(false);
    setSelectedKeys([]);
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

  const toggleKey = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const confirmRemoveSelected = () => {
    const n = selectedKeys.length;
    if (n === 0) {
      return;
    }
    Alert.alert(
      t('home.removeVersesBulkTitle', { count: n }),
      t('home.removeVersesBulkMessage'),
      [
        { text: t('ui.cancel'), style: 'cancel' },
        {
          text: t('home.removeVersesBulkConfirm'),
          style: 'destructive',
          onPress: () => {
            selectedKeys.forEach((k) => hideVerseFromSavedList(k));
            exitSelecting();
          },
        },
      ]
    );
  };

  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys]);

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

        {verses.length > 0 ? (
          !selecting ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.savedVersesManageA11y')}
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
                accessibilityLabel={t('home.removeVersesBulkA11y')}
                hitSlop={10}
                disabled={selectedKeys.length === 0}
                onPress={confirmRemoveSelected}
                style={({ pressed }) => [
                  styles.navTextHit,
                  {
                    opacity: selectedKeys.length === 0 ? 0.35 : pressed ? 0.65 : 1,
                  },
                ]}
              >
                <AppText
                  baseSize={16}
                  tone="primary"
                  style={[styles.navActionText, styles.navActionBold]}
                >
                  {selectedKeys.length === 0
                    ? t('home.removeVersesBulkActionIdle')
                    : t('home.removeVersesBulkAction', { count: selectedKeys.length })}
                </AppText>
              </Pressable>
            </View>
          )
        ) : (
          <View style={styles.navIconPlaceholder} />
        )}
      </View>

      <AppText baseSize={26} style={[styles.pageTitle, { color: ink }]} numberOfLines={2}>
        {t('home.savedVersesTitle')}
      </AppText>

      {selecting ? (
        <AppText baseSize={13} style={[styles.selectingBanner, { color: mutedInk }]}>
          {t('home.savedVersesSelectingHint')}
        </AppText>
      ) : null}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.listStack, { paddingBottom: 32 + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator
      >
        {verses.length === 0 ? (
          <AppText baseSize={15} style={{ color: mutedInk }}>
            {t('home.savedVersesEmpty')}
          </AppText>
        ) : (
          <>
            {verses.map((v, index) => {
              const key = verseKeyForScripture(v);
              const checked = selectedSet.has(key);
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
                  <View style={styles.verseCardBody}>
                    <AppText baseSize={15} style={[styles.ref, { color: theme.colors.primary }]}>
                      {v.reference || t('home.savedVerseNoReference')}
                    </AppText>
                    <AppText baseSize={16} style={{ color: ink, lineHeight: 24 }}>
                      {v.text}
                    </AppText>
                  </View>
                </>
              );
              const cardStyle = [styles.verseCard, { backgroundColor: surface }];
              return selecting ? (
                <Pressable
                  key={`${key}-${index}`}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                  onPress={() => toggleKey(key)}
                  style={cardStyle}
                >
                  {body}
                </Pressable>
              ) : (
                <View key={`${key}-${index}`} style={cardStyle}>
                  {body}
                </View>
              );
            })}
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
    gap: 14,
  },
  verseCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  rowCheckbox: {
    marginTop: 2,
  },
  verseCardBody: {
    flex: 1,
    gap: 8,
    minWidth: 0,
  },
  ref: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
