import { Fragment, useEffect } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { Easing, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import type { DailyPrayerStaticPayload, Scripture } from '../types';
import { useAppTheme } from '../hooks/useAppTheme';
import { verseKeyForScripture } from '../logic/verseKey';
import { FadeInPetition } from './LiturgicalPrayerBlocks';

function defaultStepHeading(name: string): string {
  return name.startsWith('The ') ? name.slice(4).toUpperCase() : name.toUpperCase();
}

type StaticPrayerStepsProps = {
  payload: DailyPrayerStaticPayload;
  scrollY: SharedValue<number>;
  /** Re-run first-block entrance when this changes (e.g. prayer id). */
  prayerEntranceKey?: string;
  /** Accent (e.g. border); not always suitable as scripture fill on colored surfaces. */
  primaryColor: string;
  /** Scripture / verse body + reference — must contrast with the prayer surface. */
  verseColor: string;
  inkColor: string;
  mutedInk: string;
  baseFontPx: number;
  /** __DEV__: cycle catalog variants per step with Next. */
  devStepper?: boolean;
  devVariantCursor?: number[];
  /** Parallel to steps: catalog pool length per step title. */
  devVariantTotals?: number[];
  onDevAdvanceVariant?: (stepIndex: number) => void;
  onSaveVerse?: (verse: Scripture) => void;
  /** Keys already on the Saved verses list (including from a saved whole prayer). */
  savedVerseKeySet?: Set<string>;
  /** Prayer screen background — fills the save chip so it matches the surface. */
  surfaceBackgroundColor?: string;
};

export function StaticPrayerSteps({
  payload,
  scrollY,
  prayerEntranceKey,
  primaryColor,
  verseColor,
  inkColor,
  mutedInk,
  baseFontPx,
  devStepper = false,
  devVariantCursor,
  devVariantTotals,
  onDevAdvanceVariant,
  onSaveVerse,
  savedVerseKeySet,
  surfaceBackgroundColor,
}: StaticPrayerStepsProps) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const surfaceBg = surfaceBackgroundColor ?? theme.colors.background;
  const introProgress = useSharedValue(0);

  useEffect(() => {
    introProgress.value = 0;
    introProgress.value = withTiming(1, {
      duration: 640,
      easing: Easing.out(Easing.cubic),
    });
  }, [prayerEntranceKey, payload.templateId]);

  const scriptureFontFamily = Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: 'serif',
  });

  const bodySize = Math.round(Math.max(20, baseFontPx * 1.32));
  const verseSize = Math.round(Math.max(21, baseFontPx * 1.44));
  const labelSize = Math.round(Math.max(13, baseFontPx * 0.86));
  const refSize = Math.round(Math.max(12, baseFontPx * 0.78));

  const bodyTextStyle = {
    fontSize: bodySize,
    lineHeight: Math.round(bodySize * 1.48),
    color: inkColor,
    fontWeight: '500' as const,
    letterSpacing: 0.12,
  };

  const verseRuleColor =
    verseColor.startsWith('#') && verseColor.length === 7
      ? `${verseColor}55`
      : 'rgba(128,128,128,0.35)';

  return (
    <View>
      {payload.steps.map((step, index) => {
        const total = devVariantTotals?.[index] ?? 0;
        const cur = devVariantCursor?.[index] ?? 0;
        const showDevNext = devStepper && onDevAdvanceVariant && total > 0;
        const displayLabel = step.heading ?? defaultStepHeading(step.name);
        const headingIsCustom = Boolean(step.heading);

        return (
          <FadeInPetition
            key={`${payload.templateId}-${index}`}
            scrollY={scrollY}
            introProgress={index === 0 ? introProgress : undefined}
          >
            <View
              style={[
                styles.stepBlock,
                index < payload.steps.length - 1 ? styles.stepSpacing : null,
              ]}
            >
              <View style={styles.stepNameRow}>
                <Text
                  maxFontSizeMultiplier={2}
                  style={[
                    headingIsCustom ? styles.stepHeadingPhrase : styles.stepNameCaps,
                    {
                      flex: 1,
                      fontSize: labelSize,
                      color: mutedInk,
                      opacity: 0.52,
                    },
                  ]}
                >
                  {displayLabel}
                </Text>
                {showDevNext ? (
                  <Pressable
                    accessibilityLabel={`Dev: next ${step.name} variant`}
                    onPress={() => onDevAdvanceVariant(index)}
                    style={({ pressed }) => [
                      styles.devNextBtn,
                      { borderColor: mutedInk, opacity: pressed ? 0.65 : 1 },
                    ]}
                  >
                    <Text style={[styles.devNextLabel, { color: inkColor }]}>
                      Next {cur + 1}/{total}
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              <View>
                {step.segments.map((seg, si) => {
                  const verseScripture =
                    seg.type === 'verse'
                      ? { reference: seg.reference.trim(), text: seg.text.trim() }
                      : null;
                  const verseKey = verseScripture ? verseKeyForScripture(verseScripture) : '';
                  const verseSaved = verseKey ? (savedVerseKeySet?.has(verseKey) ?? false) : false;

                  return (
                    <Fragment key={`${index}-seg-${si}`}>
                      {seg.type === 'body' ? (
                        <Text maxFontSizeMultiplier={2} style={bodyTextStyle}>
                          {seg.text}
                        </Text>
                      ) : (
                        <View style={[styles.verseBlock, { borderLeftColor: verseRuleColor }]}>
                          <Text
                            maxFontSizeMultiplier={2}
                            style={[
                              styles.verse,
                              {
                                fontFamily: scriptureFontFamily,
                                fontSize: verseSize,
                                lineHeight: Math.round(verseSize * 1.52),
                                color: verseColor,
                                opacity: 0.92,
                              },
                            ]}
                          >
                            {seg.text}
                          </Text>
                          {onSaveVerse && verseScripture ? (
                            <View style={styles.verseRefRow}>
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={
                                  verseSaved ? t('home.verseSavedA11y') : t('home.saveVerseA11y')
                                }
                                disabled={verseSaved}
                                onPress={() => onSaveVerse(verseScripture)}
                                style={({ pressed }) => [
                                  styles.verseSaveIconCircle,
                                  {
                                    borderColor: primaryColor,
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
                                  color={primaryColor}
                                  style={{ opacity: verseSaved ? 0.65 : 0.92 }}
                                />
                              </Pressable>
                              <Text
                                maxFontSizeMultiplier={2}
                                style={[
                                  styles.verseRef,
                                  styles.verseRefBesideSave,
                                  {
                                    fontFamily: scriptureFontFamily,
                                    fontSize: refSize,
                                    lineHeight: Math.round(refSize * 1.4),
                                    color: verseColor,
                                    opacity: 0.72,
                                  },
                                ]}
                              >
                                {seg.reference}
                              </Text>
                            </View>
                          ) : (
                            <Text
                              maxFontSizeMultiplier={2}
                              style={[
                                styles.verseRef,
                                {
                                  fontFamily: scriptureFontFamily,
                                  fontSize: refSize,
                                  lineHeight: Math.round(refSize * 1.4),
                                  color: verseColor,
                                  opacity: 0.72,
                                },
                              ]}
                            >
                              {seg.reference}
                            </Text>
                          )}
                        </View>
                      )}
                    </Fragment>
                  );
                })}
              </View>
            </View>
          </FadeInPetition>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stepBlock: {
    marginVertical: 0,
  },
  stepSpacing: {
    marginBottom: 44,
  },
  stepNameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  stepNameCaps: {
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  stepHeadingPhrase: {
    fontWeight: '700',
    letterSpacing: 0.35,
  },
  devNextBtn: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  devNextLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  verseBlock: {
    marginVertical: 14,
    paddingLeft: 22,
    borderLeftWidth: 2,
    position: 'relative',
  },
  verseRefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  verseSaveIconCircle: {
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
  verse: {
    fontStyle: 'italic',
    letterSpacing: 0.2,
  },
  verseRef: {
    marginTop: 6,
    fontStyle: 'italic',
    letterSpacing: 0.15,
  },
  verseRefBesideSave: {
    flex: 1,
    marginTop: 0,
    minWidth: 0,
  },
});
