import { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';

import { AppScreen } from '../components/AppScreen';
import { AppText } from '../components/AppText';
import { LiturgicalPrayerBlocks } from '../components/LiturgicalPrayerBlocks';
import { OrganicOrbButton } from '../components/OrganicOrbButton';
import { StaticPrayerSteps } from '../components/StaticPrayerSteps';
import { PRAYER_STEPS, resolvePrayerStepsTable } from '../data/staticPrayers';
import { useAppStore } from '../hooks/useAppStore';
import { useAppTheme } from '../hooks/useAppTheme';
import { collectVersesFromPrayer } from '../logic/collectVersesFromPrayer';
import { verseKeyForScripture } from '../logic/verseKey';
import { applyUserInsertionToStepText, parseStepTextIntoSegments } from '../logic/prayerParse';
import type { Scripture, StaticPrayerStepTitle } from '../types';
import { withHonorClosingPhrase } from '../utils/prayerEngine';

function prayerParagraphs(content: string) {
  return content
    .split('. ')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => (line.endsWith('.') ? line : `${line}.`));
}

function paramPrayerId(raw: string | string[] | undefined): string | undefined {
  if (raw == null) {
    return undefined;
  }
  return Array.isArray(raw) ? raw[0] : raw;
}

/** Opened from Saved prayers list — Finished returns there; otherwise home tabs. */
function paramPrayerFromSaved(raw: string | string[] | undefined): boolean {
  if (raw == null) {
    return false;
  }
  const v = Array.isArray(raw) ? raw[0] : raw;
  return v === 'saved';
}

export default function PrayerScreen() {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { id: idParam, entry: entryParam } = useLocalSearchParams<{ id?: string; entry?: string }>();
  const prayerIdFromRoute = paramPrayerId(idParam);
  const prayerFromSavedList = paramPrayerFromSaved(entryParam);
  const dailyPrayers = useAppStore((state) => state.dailyPrayers);
  const prayer = useMemo(() => {
    if (prayerIdFromRoute) {
      return dailyPrayers.find((p) => p.id === prayerIdFromRoute) ?? null;
    }
    return dailyPrayers[0] ?? null;
  }, [dailyPrayers, prayerIdFromRoute]);
  const prayerRevealInverted = useAppStore((state) => state.prayerRevealInverted);
  const setPrayerRevealInverted = useAppStore((state) => state.setPrayerRevealInverted);
  const setCompletedPrayerSessionPrayerId = useAppStore(
    (state) => state.setCompletedPrayerSessionPrayerId
  );
  const togglePrayerSaved = useAppStore((state) => state.togglePrayerSaved);
  const standalonePinnedVerses = useAppStore((state) => state.standalonePinnedVerses);
  const pinVerseToSavedList = useAppStore((state) => state.pinVerseToSavedList);
  const userProfile = useAppStore((state) => state.userProfile);
  const scrollY = useSharedValue(0);
  const [devVariantCursor, setDevVariantCursor] = useState<number[]>([]);

  const catalogTable = useMemo(
    () => resolvePrayerStepsTable(PRAYER_STEPS, userProfile.language),
    [userProfile.language]
  );

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  useFocusEffect(
    useCallback(() => {
      return () => {
        setPrayerRevealInverted(false);
      };
    }, [setPrayerRevealInverted])
  );

  useEffect(() => {
    if (!prayer) {
      router.replace('/(tabs)');
    }
  }, [prayer]);

  const surfaceBg = prayerRevealInverted ? theme.colors.primary : theme.colors.background;
  const ink = prayerRevealInverted ? theme.colors.background : theme.colors.text;
  const mutedInk = prayerRevealInverted ? `${theme.colors.background}99` : theme.colors.mutedText;

  const scriptureFontLegacy = Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: 'serif',
  });
  const legacyScriptureSize = Math.round(Math.max(18, userProfile.fontSize * 1.28));

  const bottomPad = prayerRevealInverted ? Math.max(insets.bottom, 20) : 0;
  const staticPrayerPayload =
    prayer?.staticPrayer && prayer.staticPrayer.steps.length > 0 ? prayer.staticPrayer : null;
  const liturgy =
    !staticPrayerPayload && prayer?.liturgy && prayer.liturgy.length > 0 ? prayer.liturgy : null;

  useEffect(() => {
    if (__DEV__ && staticPrayerPayload) {
      setDevVariantCursor(staticPrayerPayload.steps.map(() => 0));
    }
  }, [prayer?.id, staticPrayerPayload?.templateId, staticPrayerPayload?.steps.length]);

  const devUserHeartPreview = 'this need';

  const staticPayloadForRender = useMemo(() => {
    if (!staticPrayerPayload) {
      return null;
    }
    if (!__DEV__ || !catalogTable) {
      return staticPrayerPayload;
    }
    const n = staticPrayerPayload.steps.length;
    const cursor =
      devVariantCursor.length === n ? devVariantCursor : staticPrayerPayload.steps.map(() => 0);
    return {
      ...staticPrayerPayload,
      steps: staticPrayerPayload.steps.map((step, i) => {
        const title = step.name as StaticPrayerStepTitle;
        const pool = catalogTable[title];
        if (!pool?.length) {
          return step;
        }
        const idx = cursor[i]! % pool.length;
        const variant = pool[idx]!;
        const raw = withHonorClosingPhrase(
          title,
          applyUserInsertionToStepText(variant.text, devUserHeartPreview),
          userProfile.language,
          Math.random
        );
        return {
          name: step.name,
          heading: step.heading,
          segments: parseStepTextIntoSegments(raw),
        };
      }),
    };
  }, [staticPrayerPayload, catalogTable, devVariantCursor, devUserHeartPreview, userProfile.language]);

  const devVariantCounts = useMemo(() => {
    if (!__DEV__ || !staticPrayerPayload || !catalogTable) {
      return undefined;
    }
    return staticPrayerPayload.steps.map(
      (s) => catalogTable[s.name as StaticPrayerStepTitle]?.length ?? 0
    );
  }, [staticPrayerPayload, catalogTable]);

  const onDevAdvanceVariant = useCallback(
    (stepIndex: number) => {
      if (!staticPrayerPayload || !catalogTable) {
        return;
      }
      const nSteps = staticPrayerPayload.steps.length;
      const step = staticPrayerPayload.steps[stepIndex];
      if (!step) {
        return;
      }
      const n = catalogTable[step.name as StaticPrayerStepTitle]?.length ?? 1;
      setDevVariantCursor((prev) => {
        const base = prev.length === nSteps ? prev : staticPrayerPayload.steps.map(() => 0);
        return base.map((v, j) => (j === stepIndex ? (v + 1) % n : v));
      });
    },
    [staticPrayerPayload, catalogTable]
  );

  const savedVerseKeySet = useMemo(() => {
    const keys = new Set<string>();
    for (const v of standalonePinnedVerses) {
      keys.add(verseKeyForScripture(v));
    }
    if (prayer?.isSaved) {
      for (const v of collectVersesFromPrayer(prayer)) {
        keys.add(verseKeyForScripture(v));
      }
    }
    return keys;
  }, [standalonePinnedVerses, prayer]);

  const onSaveVerse = useCallback(
    (verse: Scripture) => {
      pinVerseToSavedList(verse);
    },
    [pinVerseToSavedList]
  );

  const finishedBg = prayerRevealInverted ? theme.colors.background : theme.colors.primary;
  const finishedInk = prayerRevealInverted ? theme.colors.primary : theme.colors.background;

  const onFinished = () => {
    if (prayer) {
      setCompletedPrayerSessionPrayerId(prayer.id);
    }
    setPrayerRevealInverted(false);
    if (prayerFromSavedList) {
      router.replace('/saved-prayers');
    } else {
      router.replace('/(tabs)');
    }
  };

  const onSavePrayer = () => {
    if (prayer && !prayer.isSaved) {
      togglePrayerSaved(prayer.id, true);
    }
  };

  const onSharePrayer = async () => {
    if (!prayer) {
      return;
    }
    await Share.share({
      message: prayer.content,
    });
  };

  if (!prayer) {
    return null;
  }

  return (
    <AppScreen style={[styles.screen, { backgroundColor: surfaceBg }]}>
      <StatusBar hidden />
      <Animated.ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom: 28 + bottomPad,
            paddingTop: 48 + insets.top,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        <View style={styles.stack}>
          {staticPrayerPayload && staticPayloadForRender ? (
            <StaticPrayerSteps
              payload={staticPayloadForRender}
              scrollY={scrollY}
              prayerEntranceKey={prayer.id}
              primaryColor={theme.colors.primary}
              verseColor={prayerRevealInverted ? ink : theme.colors.primary}
              inkColor={ink}
              mutedInk={mutedInk}
              baseFontPx={userProfile.fontSize}
              surfaceBackgroundColor={surfaceBg}
              devStepper={__DEV__}
              devVariantCursor={__DEV__ ? devVariantCursor : undefined}
              devVariantTotals={__DEV__ ? devVariantCounts : undefined}
              onDevAdvanceVariant={__DEV__ ? onDevAdvanceVariant : undefined}
              onSaveVerse={onSaveVerse}
              savedVerseKeySet={savedVerseKeySet}
            />
          ) : liturgy ? (
            <LiturgicalPrayerBlocks
              liturgy={liturgy}
              scrollY={scrollY}
              primaryColor={theme.colors.primary}
              inkColor={ink}
              baseFontPx={userProfile.fontSize}
              surfaceBackgroundColor={surfaceBg}
              onSaveVerse={onSaveVerse}
              savedVerseKeySet={savedVerseKeySet}
            />
          ) : (
            <View style={styles.legacyPrayer}>
              {prayer.scriptures.map((s, i) => {
                const refT = s.reference?.trim() ?? '';
                const textT = s.text.trim();
                if (!textT && !refT) {
                  return null;
                }
                const vk = verseKeyForScripture({ reference: refT, text: textT });
                const verseSaved = savedVerseKeySet.has(vk);
                const verseInk = prayerRevealInverted ? ink : theme.colors.primary;
                return (
                  <View
                    key={`legacy-sc-${prayer.id}-${i}`}
                    style={[
                      styles.legacyScriptureBlock,
                      { borderLeftColor: verseInk },
                    ]}
                  >
                    <Text
                      maxFontSizeMultiplier={2}
                      style={[
                        styles.legacyLine,
                        {
                          fontFamily: scriptureFontLegacy,
                          fontSize: legacyScriptureSize,
                          lineHeight: Math.round(legacyScriptureSize * 1.55),
                          color: verseInk,
                          opacity: prayerRevealInverted ? 0.92 : 0.6,
                        },
                      ]}
                    >
                      {textT}
                    </Text>
                    <View style={styles.legacyVerseRefRow}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          verseSaved ? t('home.verseSavedA11y') : t('home.saveVerseA11y')
                        }
                        disabled={verseSaved}
                        onPress={() => onSaveVerse({ reference: refT, text: textT })}
                        style={({ pressed }) => [
                          styles.legacyVerseSaveIconCircle,
                          {
                            borderColor: theme.colors.primary,
                            backgroundColor: surfaceBg,
                            opacity: verseSaved ? 0.55 : 1,
                            transform: [{ scale: pressed && !verseSaved ? 0.94 : 1 }],
                          },
                        ]}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      >
                        <Ionicons
                          name={verseSaved ? 'checkmark' : 'add'}
                          size={17}
                          color={theme.colors.primary}
                          style={{ opacity: verseSaved ? 0.65 : 0.92 }}
                        />
                      </Pressable>
                      {refT ? (
                        <Text
                          maxFontSizeMultiplier={2}
                          style={[
                            styles.legacyRef,
                            styles.legacyRefBesideSave,
                            {
                              fontFamily: scriptureFontLegacy,
                              fontSize: Math.round(legacyScriptureSize * 0.85),
                              color: verseInk,
                              opacity: prayerRevealInverted ? 0.72 : 0.5,
                            },
                          ]}
                        >
                          {refT}
                        </Text>
                      ) : (
                        <View style={styles.legacyRefBesideSaveFill} />
                      )}
                    </View>
                  </View>
                );
              })}
              {prayerParagraphs(prayer.content).map((line) => (
                <Text
                  key={line}
                  maxFontSizeMultiplier={2}
                  style={[
                    styles.legacyLine,
                    {
                      fontFamily: scriptureFontLegacy,
                      fontSize: legacyScriptureSize,
                      lineHeight: Math.round(legacyScriptureSize * 1.55),
                      color: prayerRevealInverted ? ink : theme.colors.primary,
                      opacity: prayerRevealInverted ? 0.92 : 0.6,
                    },
                  ]}
                >
                  {line}
                </Text>
              ))}
            </View>
          )}

          <View style={styles.prayerFooter}>
            <View style={styles.saveShareRow}>
              {!prayer.isSaved ? (
                <>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('home.savePrayer')}
                    onPress={onSavePrayer}
                    style={({ pressed }) => [styles.linkHit, { opacity: pressed ? 0.6 : 1 }]}
                  >
                    <AppText baseSize={17} style={[styles.footerLink, { color: ink }]}>
                      {t('home.savePrayer')}
                    </AppText>
                  </Pressable>
                  <View style={[styles.saveShareDivider, { backgroundColor: mutedInk }]} />
                </>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.sharePrayer')}
                onPress={() => void onSharePrayer()}
                style={({ pressed }) => [styles.linkHit, { opacity: pressed ? 0.6 : 1 }]}
              >
                <AppText baseSize={17} style={[styles.footerLink, { color: ink }]}>
                  {t('home.sharePrayer')}
                </AppText>
              </Pressable>
            </View>
            <OrganicOrbButton
              label={t('home.finished')}
              accentColor={finishedBg}
              labelColor={finishedInk}
              accessibilityLabel={t('home.finishedA11y')}
              onPress={onFinished}
              containerStyle={styles.finishedOrbSlot}
            />
          </View>
        </View>
      </Animated.ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
  },
  stack: {
    gap: 20,
  },
  legacyPrayer: {
    gap: 16,
  },
  legacyScriptureBlock: {
    gap: 8,
    marginBottom: 8,
    paddingLeft: 22,
    borderLeftWidth: 2,
    position: 'relative',
  },
  legacyVerseRefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  legacyVerseSaveIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth * 2,
    marginLeft: -19,
    marginRight: 10,
    flexShrink: 0,
  },
  legacyRef: {
    fontStyle: 'italic',
    letterSpacing: 0.15,
  },
  legacyRefBesideSave: {
    flex: 1,
    minWidth: 0,
  },
  legacyRefBesideSaveFill: {
    flex: 1,
    minHeight: 0,
  },
  legacyLine: {
    fontStyle: 'italic',
    letterSpacing: 0.2,
    marginBottom: 4,
  },
  prayerFooter: {
    marginTop: 12,
    alignItems: 'center',
    gap: 10,
    paddingTop: 8,
    paddingBottom: 4,
  },
  saveShareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    flexWrap: 'wrap',
  },
  linkHit: {
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  footerLink: {
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  saveShareDivider: {
    width: 1,
    height: 16,
    opacity: 0.35,
  },
  finishedOrbSlot: {
    marginTop: 4,
  },
});
