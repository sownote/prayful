import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  type LayoutChangeEvent,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import {
  FEELING_STRIP_NATIVE_HEIGHT,
  FEELING_STRIP_NATIVE_WIDTH,
  FEELING_STRIP_SOURCE,
} from '../constants/feelingStripAsset';
import { MOOD_LABELS, MOOD_PANEL_COUNT, OTHER_MOOD_INDEX } from '../constants/moodPaths';
import { AppText } from './AppText';

const AnimatedImage = Animated.createAnimatedComponent(Image);

type MoodSelectorProps = {
  primary: string;
  selectedIndex: number;
  customMood: string;
  onIndexChange: (index: number) => void;
  onCustomMoodChange: (value: string) => void;
  headingPrefix?: string;
  splitHeadingLines?: boolean;
  hideSwipeHint?: boolean;
  stripMarginTop?: number;
  stripMarginBottom?: number;
  otherLabelFallback?: string;
  otherPlaceholder?: string;
  otherInputVerticalOffset?: number;
  /** Match parent `paddingHorizontal` so the strip spans the full device width. */
  horizontalInsetBleed?: number;
  /** Optional style on outer wrapper (e.g. negative margin to tuck under greeting). */
  containerStyle?: StyleProp<ViewStyle>;
};

export function MoodSelector({
  primary,
  selectedIndex,
  customMood,
  onIndexChange,
  onCustomMoodChange,
  headingPrefix,
  splitHeadingLines = false,
  hideSwipeHint = false,
  stripMarginTop = 0,
  stripMarginBottom = 0,
  otherLabelFallback,
  otherPlaceholder,
  otherInputVerticalOffset = -28,
  horizontalInsetBleed = 0,
  containerStyle,
}: MoodSelectorProps) {
  const { t } = useTranslation();
  const { width: windowWidth } = useWindowDimensions();
  const pagerRef = useRef<FlatList<(typeof MOOD_LABELS)[number]> | null>(null);

  const pageWidth = windowWidth;
  const pageWidthSV = useSharedValue(pageWidth);
  const scrollX = useSharedValue(selectedIndex * pageWidth);
  const scrollProgress = useSharedValue(selectedIndex);
  const roundedIndex = useSharedValue(selectedIndex);
  const inputReveal = useSharedValue(selectedIndex === OTHER_MOOD_INDEX ? 1 : 0);
  const [previewIndex, setPreviewIndex] = useState(selectedIndex);
  const [headingBlockHeight, setHeadingBlockHeight] = useState(0);
  const localizedMoodLabels = useMemo(
    () => [
      t('builder.moods.happy'),
      t('builder.moods.sad'),
      t('builder.moods.confused'),
      t('builder.moods.angry'),
      t('builder.moods.tired'),
      t('builder.moods.awful'),
      t('builder.moods.other'),
    ],
    [t]
  );

  const feelingLabel = useMemo(() => {
    if (previewIndex === OTHER_MOOD_INDEX) {
      const custom = customMood.trim();
      if (custom.length > 0) {
        return custom;
      }
      return otherLabelFallback ?? localizedMoodLabels[OTHER_MOOD_INDEX] ?? t('builder.moods.other');
    }
    return localizedMoodLabels[previewIndex] ?? t('builder.moods.happy');
  }, [customMood, localizedMoodLabels, otherLabelFallback, previewIndex, t]);

  const feelingHeading = useMemo(() => {
    if (splitHeadingLines) {
      const prefix = headingPrefix?.trim() || "I'm feeling";
      return `${prefix}\n${feelingLabel}`;
    }
    return t('builder.feelingPrefix', { feeling: feelingLabel });
  }, [feelingLabel, headingPrefix, splitHeadingLines, t]);

  const { stripHeight, totalStripWidth } = useMemo(() => {
    const totalW = pageWidth * MOOD_PANEL_COUNT;
    const h = totalW * (FEELING_STRIP_NATIVE_HEIGHT / FEELING_STRIP_NATIVE_WIDTH);
    return { stripHeight: h, totalStripWidth: totalW };
  }, [pageWidth]);

  useEffect(() => {
    pageWidthSV.value = pageWidth;
  }, [pageWidth, pageWidthSV]);

  useEffect(() => {
    inputReveal.value = withTiming(previewIndex === OTHER_MOOD_INDEX ? 1 : 0, { duration: 240 });
  }, [inputReveal, previewIndex]);

  useEffect(() => {
    const offset = selectedIndex * pageWidth;
    scrollX.value = offset;
    scrollProgress.value = selectedIndex;
    roundedIndex.value = selectedIndex;
    setPreviewIndex(selectedIndex);
    pagerRef.current?.scrollToOffset({
      offset,
      animated: false,
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- scrollX/scrollProgress/roundedIndex are Reanimated shared values
  }, [pageWidth, selectedIndex]);

  useAnimatedReaction(
    () => roundedIndex.value,
    (next, prev) => {
      if (next !== prev) {
        runOnJS(setPreviewIndex)(next);
      }
    }
  );

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      const x = event.contentOffset.x;
      const pw = Math.max(pageWidthSV.value, 1);
      scrollX.value = x;
      scrollProgress.value = x / pw;
      roundedIndex.value = Math.max(0, Math.min(MOOD_PANEL_COUNT - 1, Math.round(x / pw)));
    },
    onMomentumEnd: (event) => {
      const x = event.contentOffset.x;
      const pw = Math.max(pageWidthSV.value, 1);
      const index = Math.max(0, Math.min(MOOD_PANEL_COUNT - 1, Math.round(x / pw)));
      scrollX.value = x;
      scrollProgress.value = index;
      roundedIndex.value = index;
      runOnJS(onIndexChange)(index);
    },
  });

  const stripSlideStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -scrollX.value }],
  }));

  const moodLabelStyle = useAnimatedStyle(() => {
    const distance = Math.min(1, Math.abs(scrollProgress.value - roundedIndex.value));
    return {
      opacity: 1 - distance * 0.45,
      transform: [{ translateY: distance * 10 }, { scale: 1 - distance * 0.05 }],
    };
  });

  const otherInputStyle = useAnimatedStyle(() => ({
    opacity: inputReveal.value,
    transform: [
      {
        translateY: (1 - inputReveal.value) * 12,
      },
    ],
  }));

  const onHeadingLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0 && Math.abs(h - headingBlockHeight) > 0.5) {
      setHeadingBlockHeight(h);
    }
  };

  const otherInputTop =
    headingBlockHeight > 0
      ? headingBlockHeight + stripHeight * 0.26
      : stripHeight * 0.24;

  const handleCustomMoodChange = (value: string) => {
    // Enforce a single-word feeling; drop anything after first whitespace.
    const oneWord = value.trimStart().split(/\s+/)[0] ?? '';
    onCustomMoodChange(oneWord);
  };

  return (
    <View style={[styles.wrapper, containerStyle]}>
      <View
        style={[
          styles.swipeArea,
          horizontalInsetBleed > 0 && {
            width: windowWidth,
            marginHorizontal: -horizontalInsetBleed,
            alignSelf: 'center',
          },
        ]}
      >
        <View pointerEvents="none" style={styles.visualLayer}>
          <View onLayout={onHeadingLayout}>
            <Animated.View style={[styles.labelBlock, moodLabelStyle]}>
              {splitHeadingLines ? (
                <>
                  <AppText
                    baseSize={24}
                    tone="primary"
                    style={[styles.label, styles.labelPrefix, { color: primary }]}
                  >
                    {headingPrefix?.trim() || "I'm feeling"}
                  </AppText>
                  <AppText baseSize={30} tone="primary" style={[styles.label, { color: primary }]}>
                    {feelingLabel}
                  </AppText>
                </>
              ) : (
                <AppText baseSize={26} tone="primary" style={[styles.label, { color: primary }]}>
                  {feelingHeading}
                </AppText>
              )}
              {hideSwipeHint ? null : (
                <AppText baseSize={13} tone="primary" style={[styles.swipeHint, { color: primary }]}>
                  {t('builder.swipeHint')}
                </AppText>
              )}
            </Animated.View>
          </View>

          <View
            style={[
              styles.canvasShell,
              {
                minHeight: Math.ceil(stripHeight) + 4,
                marginTop: stripMarginTop,
                marginBottom: stripMarginBottom,
              },
            ]}
          >
            <View style={[styles.stripViewport, { height: stripHeight }]}>
              <AnimatedImage
                source={FEELING_STRIP_SOURCE}
                resizeMode="stretch"
                style={[
                  {
                    width: totalStripWidth,
                    height: stripHeight,
                    tintColor: primary,
                  },
                  stripSlideStyle,
                ]}
              />
            </View>
          </View>
        </View>

        <Animated.FlatList
          ref={pagerRef}
          horizontal
          pagingEnabled
          bounces={false}
          data={MOOD_LABELS}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          keyboardShouldPersistTaps="handled"
          initialScrollIndex={selectedIndex}
          getItemLayout={(_, index) => ({
            length: pageWidth,
            offset: pageWidth * index,
            index,
          })}
          scrollEventThrottle={1}
          onScroll={onScroll}
          renderItem={() => <View style={{ width: pageWidth }} />}
          style={styles.pagerOverlay}
        />

        <Animated.View
          pointerEvents={previewIndex === OTHER_MOOD_INDEX ? 'auto' : 'none'}
          style={[
            styles.otherFloating,
            otherInputStyle,
            { top: otherInputTop },
          ]}
        >
          <TextInput
            value={customMood}
            onChangeText={handleCustomMoodChange}
            placeholder={otherPlaceholder ?? t('builder.otherPlaceholder')}
            placeholderTextColor={primary}
            textAlign="center"
            autoCorrect={false}
            autoCapitalize="words"
            returnKeyType="done"
            maxLength={24}
            style={[
              styles.otherInputOnStrip,
              { color: primary, marginTop: otherInputVerticalOffset },
            ]}
          />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    alignItems: 'center',
  },
  swipeArea: {
    width: '100%',
    position: 'relative',
  },
  visualLayer: {
    width: '100%',
  },
  pagerOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1,
  },
  labelBlock: {
    alignItems: 'center',
    gap: 4,
    paddingBottom: 2,
  },
  label: {
    fontWeight: '700',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  labelPrefix: {
    fontWeight: '300',
    letterSpacing: 0.3,
  },
  swipeHint: {
    fontWeight: '500',
    textAlign: 'center',
    opacity: 0.72,
    letterSpacing: 0.4,
  },
  canvasShell: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  stripViewport: {
    width: '100%',
    overflow: 'hidden',
    position: 'relative',
  },
  otherFloating: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 2,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  otherInputOnStrip: {
    width: '100%',
    maxWidth: 340,
    minHeight: 48,
    paddingVertical: 10,
    fontSize: 22,
    fontWeight: '500',
  },
});
