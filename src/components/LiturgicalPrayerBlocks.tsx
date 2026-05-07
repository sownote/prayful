import type { ReactNode } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LayoutChangeEvent, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { verseKeyForScripture } from '../logic/verseKey';
import { useAppTheme } from '../hooks/useAppTheme';
import type { PrayerLiturgyPetition, Scripture } from '../types';

const REVEAL_ABOVE = 240;
const REVEAL_BELOW = 40;

export function FadeInPetition({
  scrollY,
  children,
  introProgress,
}: {
  scrollY: SharedValue<number>;
  children: ReactNode;
  /** 0→1 mount reveal (e.g. first prayer block); omit for scroll-only fade. */
  introProgress?: SharedValue<number>;
}) {
  const layoutY = useSharedValue(-1);

  const onLayout = (e: LayoutChangeEvent) => {
    layoutY.value = e.nativeEvent.layout.y;
  };

  const animatedStyle = useAnimatedStyle(() => {
    const y = layoutY.value;
    let scrollOpacity = 1;
    let scrollTY = 0;
    if (y < 0) {
      scrollOpacity = 1;
      scrollTY = 0;
    } else {
      const start = y - REVEAL_ABOVE;
      const end = y - REVEAL_BELOW;
      scrollOpacity = interpolate(scrollY.value, [start, end], [0.1, 1], Extrapolation.CLAMP);
      scrollTY = interpolate(scrollY.value, [start, end], [20, 0], Extrapolation.CLAMP);
    }
    const intro = introProgress?.value ?? 1;
    const introTY = (1 - intro) * 16;
    return {
      opacity: scrollOpacity * intro,
      transform: [{ translateY: scrollTY + introTY }],
    };
  });

  return (
    <Animated.View onLayout={onLayout} style={animatedStyle}>
      {children}
    </Animated.View>
  );
}

type LiturgicalPrayerBlocksProps = {
  liturgy: PrayerLiturgyPetition[];
  scrollY: SharedValue<number>;
  /** Lord’s Prayer / scripture: 60% opacity of this color (per spec). */
  primaryColor: string;
  /** Body / conversation (focus lines): full ink. */
  inkColor: string;
  baseFontPx: number;
  onSaveVerse?: (verse: Scripture) => void;
  savedVerseKeySet?: Set<string>;
  /** Matches prayer screen background for the save chip fill. */
  surfaceBackgroundColor?: string;
};

export function LiturgicalPrayerBlocks({
  liturgy,
  scrollY,
  primaryColor,
  inkColor,
  baseFontPx,
  onSaveVerse,
  savedVerseKeySet,
  surfaceBackgroundColor,
}: LiturgicalPrayerBlocksProps) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const surfaceBg = surfaceBackgroundColor ?? theme.colors.background;
  const scriptureFontFamily = Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: 'serif',
  });

  const scriptureSize = Math.round(Math.max(18, baseFontPx * 1.32));
  const focusSize = Math.round(Math.max(17, baseFontPx * 1.12));

  return (
    <View>
      {liturgy.map((petition, index) => (
        <FadeInPetition key={`petition-${index}`} scrollY={scrollY}>
          <View
            style={[
              styles.petition,
              index < liturgy.length - 1 ? styles.petitionSpacing : null,
            ]}
          >
            {petition.scriptureLines.length > 0 ? (
              <View
                style={[
                  styles.scriptureAccentBlock,
                  { borderLeftColor: primaryColor },
                ]}
              >
                <View>
                  {petition.scriptureLines.map((line, lineIndex) => (
                    <Text
                      key={`${index}-s-${lineIndex}`}
                      maxFontSizeMultiplier={2}
                      style={[
                        styles.scripture,
                        {
                          fontFamily: scriptureFontFamily,
                          fontSize: scriptureSize,
                          lineHeight: Math.round(scriptureSize * 1.58),
                          color: primaryColor,
                          opacity: 0.6,
                          marginTop: lineIndex > 0 ? 16 : 0,
                        },
                      ]}
                    >
                      {line}
                    </Text>
                  ))}
                </View>
                {onSaveVerse ? (() => {
                  const verse: Scripture = {
                    reference: '',
                    text: petition.scriptureLines.join('\n\n').trim(),
                  };
                  const vk = verseKeyForScripture(verse);
                  const verseSaved = savedVerseKeySet?.has(vk) ?? false;
                  return (
                    <View style={styles.scriptureSaveIconRow}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          verseSaved ? t('home.verseSavedA11y') : t('home.saveVerseA11y')
                        }
                        disabled={verseSaved}
                        onPress={() => onSaveVerse(verse)}
                        style={({ pressed }) => [
                          styles.scriptureSaveIconCircle,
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
                      <View style={styles.scriptureSaveIconRowFill} />
                    </View>
                  );
                })() : null}
              </View>
            ) : null}
            {petition.focusLine ? (
              <Text
                key={`${index}-f`}
                maxFontSizeMultiplier={2}
                style={[
                  styles.focus,
                  {
                    fontSize: focusSize,
                    lineHeight: Math.round(focusSize * 1.48),
                    color: inkColor,
                    marginTop: petition.scriptureLines.length > 0 ? 24 : 0,
                  },
                ]}
              >
                {petition.focusLine}
              </Text>
            ) : null}
          </View>
        </FadeInPetition>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  petition: {
    marginVertical: 0,
  },
  petitionSpacing: {
    marginBottom: 44,
  },
  scripture: {
    fontStyle: 'italic',
    letterSpacing: 0.25,
    fontWeight: '400',
  },
  focus: {
    fontWeight: '500',
    letterSpacing: 0.15,
  },
  scriptureAccentBlock: {
    marginTop: 0,
    paddingLeft: 22,
    borderLeftWidth: 2,
    position: 'relative',
  },
  scriptureSaveIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  scriptureSaveIconRowFill: {
    flex: 1,
    minHeight: 0,
  },
  scriptureSaveIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth * 2,
    marginLeft: -19,
    flexShrink: 0,
  },
});
