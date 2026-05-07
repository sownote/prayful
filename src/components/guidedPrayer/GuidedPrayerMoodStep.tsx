import type { RefObject } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { AppText } from '../AppText';
import { MoodSelector } from '../MoodSelector';
import { OrganicOrbButton, type OrganicOrbButtonHandle } from '../OrganicOrbButton';
import { OTHER_MOOD_INDEX } from '../../constants/moodPaths';

export type GuidedPrayerMoodStepProps = {
  paddingTop: number;
  /** Mood strip “primary” color (selected pill / accents). */
  moodAccent: string;
  /** When set, bottom orb uses these inverted colors (onboarding flood step). */
  floodOrb?: { accent: string; label: string };
  selectedIndex: number;
  customMood: string;
  onIndexChange: (index: number) => void;
  onCustomMoodChange: (text: string) => void;
  swipeHint: string;
  continueLabel: string;
  continueA11y?: string;
  onContinue: () => void;
  continueOrbRef: RefObject<OrganicOrbButtonHandle | null>;
  continueOrbWrapRef: RefObject<View | null>;
  /** Fade swipe hint when mood index is default (0). */
  hintOpacity?: Animated.Value;
  swipeHintColor: string;
};

export function GuidedPrayerMoodStep({
  paddingTop,
  moodAccent,
  floodOrb,
  selectedIndex,
  customMood,
  onIndexChange,
  onCustomMoodChange,
  swipeHint,
  swipeHintColor,
  continueLabel,
  continueA11y,
  onContinue,
  continueOrbRef,
  continueOrbWrapRef,
  hintOpacity,
}: GuidedPrayerMoodStepProps) {
  const hintWrap = hintOpacity ? (
    <Animated.View style={{ opacity: hintOpacity }}>
      <AppText baseSize={13} style={[styles.swipeHint, { color: swipeHintColor }]}>
        {swipeHint}
      </AppText>
    </Animated.View>
  ) : (
    <AppText baseSize={13} style={[styles.swipeHint, { color: swipeHintColor }]}>
      {swipeHint}
    </AppText>
  );

  return (
    <View style={[styles.root, { paddingTop }]}>
      <View style={styles.moodBlock}>
        <MoodSelector
          selectedIndex={selectedIndex}
          customMood={customMood}
          onIndexChange={onIndexChange}
          onCustomMoodChange={onCustomMoodChange}
          primary={moodAccent}
          headingPrefix="I'm feeling"
          splitHeadingLines
          hideSwipeHint
          stripMarginTop={42}
          stripMarginBottom={22}
          otherLabelFallback=""
          otherPlaceholder="Type a word you're feeling."
          otherInputVerticalOffset={8}
          horizontalInsetBleed={0}
          containerStyle={styles.moodSelector}
        />
      </View>
      <View style={styles.bottom}>
        {hintWrap}
        <OrganicOrbButton
          ref={continueOrbRef}
          wrapRef={continueOrbWrapRef}
          label={continueLabel}
          accessibilityLabel={continueA11y ?? continueLabel}
          onPress={onContinue}
          accentColor={floodOrb?.accent ?? moodAccent}
          labelColor={floodOrb?.label ?? moodAccent}
          disabled={selectedIndex === OTHER_MOOD_INDEX && !customMood.trim()}
          containerStyle={styles.orb}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'space-between',
  },
  moodBlock: {
    flexShrink: 0,
  },
  moodSelector: {
    marginTop: 18,
  },
  bottom: {
    gap: 0,
    marginTop: -12,
  },
  swipeHint: {
    textAlign: 'center',
    letterSpacing: 0.25,
    marginTop: 0,
  },
  orb: {
    marginHorizontal: -24,
    marginBottom: 18,
  },
});
