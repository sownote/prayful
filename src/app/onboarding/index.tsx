import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StatusBar } from 'expo-status-bar';
import { useSharedValue } from 'react-native-reanimated';

import { AppScreen } from '../../components/AppScreen';
import { AppText } from '../../components/AppText';
import { OrganicOrbButton, type OrganicOrbButtonHandle } from '../../components/OrganicOrbButton';
import { PrayGenerationOverlay } from '../../components/PrayGenerationOverlay';
import { StaticPrayerSteps } from '../../components/StaticPrayerSteps';
import { GuidedPrayerMoodStep } from '../../components/guidedPrayer/GuidedPrayerMoodStep';
import { GuidedPrayerNeedTagsStep } from '../../components/guidedPrayer/GuidedPrayerNeedTagsStep';
import { MOOD_LABELS, OTHER_MOOD_INDEX } from '../../constants/moodPaths';
import { GUIDED_PRAYER_NEED_TAGS } from '../../constants/guidedPrayerNeedTags';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAppStore } from '../../hooks/useAppStore';
import {
  intentionToRecipe,
  type OnboardingIntentionId,
} from '../../logic/onboardingPrayerPreview';
import { materializeStaticPrayer } from '../../logic/staticPrayerBuild';
import type { DailyPrayer } from '../../types';

const STEP_COUNT = 5;

const STEP_FOUR_GOALS: readonly {
  id: string;
  label: string;
  intention: OnboardingIntentionId;
}[] = [
  { id: 'prayer-life', label: 'Help with my prayer life', intention: 'dailyRhythm' },
  { id: 'store-requests', label: 'Track my prayer requests', intention: 'dailyRhythm' },
  { id: 'scripture-prayer', label: 'Use scripture in my prayer', intention: 'clarity' },
  { id: 'not-sure', label: "I'm not really sure", intention: 'peace' },
];

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();

  const completeOnboarding = useAppStore((state) => state.completeOnboarding);
  const updateUserProfile = useAppStore((state) => state.updateUserProfile);
  const upsertDailyPrayer = useAppStore((state) => state.upsertDailyPrayer);
  const setLastPrayerGenerated = useAppStore((state) => state.setLastPrayerGenerated);
  const language = useAppStore((state) => state.userProfile.language);

  const [step, setStep] = useState(0);
  const [moodIndex, setMoodIndex] = useState(0);
  const [customMood, setCustomMood] = useState('');
  const [intention, setIntention] = useState<OnboardingIntentionId>('dailyRhythm');
  const [selectedAppGoalIds, setSelectedAppGoalIds] = useState<string[]>([]);
  const [selectedNeedTags, setSelectedNeedTags] = useState<string[]>([]);
  const [customNeedTags, setCustomNeedTags] = useState<string[]>([]);
  const [addingCustomTag, setAddingCustomTag] = useState(false);
  const [customTagDraft, setCustomTagDraft] = useState('');
  const [transitionPhase, setTransitionPhase] = useState<null | 'expanding'>(null);
  const [transitionCenter, setTransitionCenter] = useState<{ x: number; y: number } | null>(null);
  const [transitionRayVariant, setTransitionRayVariant] = useState(0);
  const [transitionTargetStep, setTransitionTargetStep] = useState<number | null>(null);
  const [screenFiveLoading, setScreenFiveLoading] = useState(false);
  const [screenFiveReady, setScreenFiveReady] = useState(false);

  const scrollY = useSharedValue(0);
  const onStepFiveScroll = (e: { nativeEvent: { contentOffset: { y: number } } }) => {
    scrollY.value = e.nativeEvent.contentOffset.y;
  };
  const beginOrbRef = useRef<OrganicOrbButtonHandle>(null);
  const beginOrbWrapRef = useRef<View>(null);
  const stepTwoOrbRef = useRef<OrganicOrbButtonHandle>(null);
  const stepTwoOrbWrapRef = useRef<View>(null);
  const stepThreeOrbRef = useRef<OrganicOrbButtonHandle>(null);
  const stepThreeOrbWrapRef = useRef<View>(null);
  const stepFourOrbRef = useRef<OrganicOrbButtonHandle>(null);
  const stepFourOrbWrapRef = useRef<View>(null);
  const enterProgress = useRef(new Animated.Value(0)).current;
  const stepTwoHintOpacity = useRef(new Animated.Value(1)).current;
  const activeMoodLabel =
    moodIndex === OTHER_MOOD_INDEX ? customMood.trim() || 'General' : MOOD_LABELS[moodIndex];
  const isFloodStep = step === 1;
  const isStepFourInverted = step === 3;
  const floodText = theme.colors.onPrimary;
  const floodMuted = `${theme.colors.onPrimary}B8`;
  const stepFourText = theme.colors.onPrimary;
  const stepFourMuted = `${theme.colors.onPrimary}B8`;
  const stepFiveRecipe = intentionToRecipe(intention);
  const stepFiveResult = materializeStaticPrayer(activeMoodLabel, '', language, stepFiveRecipe);
  const stepFivePayload = stepFiveResult?.staticPrayer ?? null;
  const stepFiveLoadingMessages = [
    'Composing your first prayer…',
    'Weaving scripture into your words…',
    'Almost ready.',
  ];

  useEffect(() => {
    enterProgress.setValue(0);
    Animated.timing(enterProgress, {
      toValue: 1,
      duration: 520,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enterProgress, step]);

  useEffect(() => {
    if (step !== 1) {
      stepTwoHintOpacity.setValue(1);
      return;
    }
    Animated.timing(stepTwoHintOpacity, {
      toValue: moodIndex === 0 ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [moodIndex, step, stepTwoHintOpacity]);

  useEffect(() => {
    if (step !== 4) {
      setScreenFiveLoading(false);
      setScreenFiveReady(false);
      return;
    }
    setScreenFiveReady(false);
    setScreenFiveLoading(true);
  }, [step]);

  useEffect(() => {
    if (step !== 4 || !stepFiveResult) {
      return;
    }
    const date = new Date().toISOString().split('T')[0];
    const prayerPayload: DailyPrayer = {
      id: `daily-${date}`,
      date,
      feeling: activeMoodLabel || 'General',
      situation: stepFiveResult.staticPrayer.category,
      content: stepFiveResult.content,
      staticPrayer: stepFiveResult.staticPrayer,
      scriptures: [],
      isSaved: false,
    };
    upsertDailyPrayer(prayerPayload);
    setLastPrayerGenerated(date);
  }, [
    activeMoodLabel,
    setLastPrayerGenerated,
    step,
    stepFiveResult,
    upsertDailyPrayer,
  ]);

  const introWordmarkAnim = {
    opacity: enterProgress.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0, 0.6, 1] }),
    transform: [
      {
        translateY: enterProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [18, 0],
        }),
      },
    ],
  } as const;
  const introTitleAnim = {
    opacity: enterProgress.interpolate({
      inputRange: [0.1, 1],
      outputRange: [0, 1],
      extrapolate: 'clamp',
    }),
    transform: [
      {
        translateY: enterProgress.interpolate({
          inputRange: [0.1, 1],
          outputRange: [24, 0],
          extrapolate: 'clamp',
        }),
      },
    ],
  } as const;
  const introCtaAnim = {
    opacity: enterProgress.interpolate({
      inputRange: [0.24, 1],
      outputRange: [0, 1],
      extrapolate: 'clamp',
    }),
    transform: [
      {
        translateY: enterProgress.interpolate({
          inputRange: [0.24, 1],
          outputRange: [30, 0],
          extrapolate: 'clamp',
        }),
      },
    ],
  } as const;
  const sectionAnim = {
    opacity: enterProgress.interpolate({
      inputRange: [0.06, 1],
      outputRange: [0, 1],
      extrapolate: 'clamp',
    }),
    transform: [
      {
        translateY: enterProgress.interpolate({
          inputRange: [0.06, 1],
          outputRange: [18, 0],
          extrapolate: 'clamp',
        }),
      },
    ],
  } as const;
  const persistPrefsForBuilder = useCallback(() => {
    updateUserProfile({
      lastMoodIndex: moodIndex,
      lastCustomMood: moodIndex === OTHER_MOOD_INDEX ? customMood.trim() : undefined,
      onboardingFirstRecipeKey: intentionToRecipe(intention),
    });
  }, [customMood, intention, moodIndex, updateUserProfile]);

  const goNext = () => {
    if (step === 1 && moodIndex === OTHER_MOOD_INDEX && !customMood.trim()) {
      return;
    }
    if (step === 1) {
      onStepTwoContinuePress();
      return;
    }
    if (step === 2) {
      onStepThreeContinuePress();
      return;
    }
    if (step === 3) {
      onStepFourContinuePress();
      return;
    }
    if (step < STEP_COUNT - 1) {
      setStep((s) => s + 1);
      return;
    }
    completeOnboarding();
    router.replace('/auth/');
  };

  const onBeginPress = () => {
    if (transitionPhase) {
      return;
    }
    beginOrbRef.current?.stopAmbientAnimations();
    const startExpand = (x: number, y: number) => {
      setTransitionRayVariant((v) => (v + 1) % 3);
      setTransitionCenter({ x, y });
      setTransitionTargetStep(1);
      setTransitionPhase('expanding');
    };
    if (beginOrbWrapRef.current) {
      beginOrbWrapRef.current.measureInWindow((x, y, w, h) => {
        startExpand(x + w / 2, y + h / 2);
      });
      return;
    }
    const { width, height } = Dimensions.get('window');
    startExpand(width / 2, height * 0.72);
  };

  const onStepTwoContinuePress = () => {
    if (transitionPhase) {
      return;
    }
    stepTwoOrbRef.current?.stopAmbientAnimations();
    const startExpand = (x: number, y: number) => {
      setTransitionRayVariant((v) => (v + 1) % 3);
      setTransitionCenter({ x, y });
      setTransitionTargetStep(2);
      setTransitionPhase('expanding');
    };
    if (stepTwoOrbWrapRef.current) {
      stepTwoOrbWrapRef.current.measureInWindow((x, y, w, h) => {
        startExpand(x + w / 2, y + h / 2);
      });
      return;
    }
    const { width, height } = Dimensions.get('window');
    startExpand(width / 2, height * 0.8);
  };

  const onStepThreeContinuePress = () => {
    if (transitionPhase) {
      return;
    }
    const firstTagId = selectedNeedTags[0];
    const mapped = firstTagId
      ? GUIDED_PRAYER_NEED_TAGS.find((tag) => tag.id === firstTagId)?.intention
      : undefined;
    const derived: OnboardingIntentionId =
      mapped ?? (selectedNeedTags.length > 0 ? 'trouble' : 'dailyRhythm');
    setIntention(derived);
    stepThreeOrbRef.current?.stopAmbientAnimations();
    const startExpand = (x: number, y: number) => {
      setTransitionRayVariant((v) => (v + 1) % 3);
      setTransitionCenter({ x, y });
      setTransitionTargetStep(3);
      setTransitionPhase('expanding');
    };
    if (stepThreeOrbWrapRef.current) {
      stepThreeOrbWrapRef.current.measureInWindow((x, y, w, h) => {
        startExpand(x + w / 2, y + h / 2);
      });
      return;
    }
    const { width, height } = Dimensions.get('window');
    startExpand(width / 2, height * 0.8);
  };

  const onTransitionExpandComplete = () => {
    setTransitionPhase(null);
    setTransitionCenter(null);
    if (transitionTargetStep !== null) {
      setStep(transitionTargetStep);
    }
    setTransitionTargetStep(null);
  };

  const onStepFourContinuePress = () => {
    if (transitionPhase) {
      return;
    }
    if (selectedAppGoalIds.length === 0) {
      return;
    }
    const selectedGoal = STEP_FOUR_GOALS.find((goal) => selectedAppGoalIds.includes(goal.id));
    if (selectedGoal) {
      setIntention(selectedGoal.intention);
    }
    persistPrefsForBuilder();
    stepFourOrbRef.current?.stopAmbientAnimations();
    const startExpand = (x: number, y: number) => {
      setTransitionRayVariant((v) => (v + 1) % 3);
      setTransitionCenter({ x, y });
      setTransitionTargetStep(4);
      setTransitionPhase('expanding');
    };
    if (stepFourOrbWrapRef.current) {
      stepFourOrbWrapRef.current.measureInWindow((x, y, w, h) => {
        startExpand(x + w / 2, y + h / 2);
      });
      return;
    }
    const { width, height } = Dimensions.get('window');
    startExpand(width / 2, height * 0.8);
  };

  const onToggleNeedTag = (id: string) => {
    setSelectedNeedTags((prev) => {
      if (prev.includes(id)) {
        return prev.filter((entry) => entry !== id);
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, id];
    });
  };

  const onCustomTagSubmit = () => {
    const clean = customTagDraft.trim().split(/\s+/)[0]?.trim() ?? '';
    if (!clean) {
      setAddingCustomTag(false);
      setCustomTagDraft('');
      return;
    }
    const normalized = clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
    setCustomNeedTags((prev) => {
      if (prev.some((entry) => entry.toLowerCase() === normalized.toLowerCase())) {
        return prev;
      }
      return [...prev, normalized];
    });
    setSelectedNeedTags((prev) => {
      const exists = prev.some((entry) => entry.toLowerCase() === normalized.toLowerCase());
      if (exists) {
        return prev;
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, normalized];
    });
    setAddingCustomTag(false);
    setCustomTagDraft('');
  };

  const finishOnboardingToAuth = () => {
    completeOnboarding();
    router.replace('/auth/');
  };
  const primaryLabelStyle = { color: theme.colors.onPrimary, fontWeight: '600' as const };

  const zenTop = theme.colors.background;
  const zenBottom = theme.colors.surface;
  const transitionRayColor =
    transitionTargetStep === 2 || transitionTargetStep === 4
      ? theme.colors.onPrimary
      : theme.colors.primary;
  const overlayVisible = transitionPhase !== null || screenFiveLoading;
  const overlayPhase: 'expanding' | 'loading' | null = transitionPhase ?? (screenFiveLoading ? 'loading' : null);
  const overlayPrimary = transitionPhase
    ? transitionRayColor
    : screenFiveLoading
      ? theme.colors.onPrimary
      : theme.colors.primary;
  const overlayText =
    transitionPhase && (transitionTargetStep === 2 || transitionTargetStep === 4)
      ? theme.colors.primary
      : screenFiveLoading
        ? theme.colors.primary
        : theme.colors.onPrimary;

  return (
    <AppScreen style={styles.screen}>
      <StatusBar hidden />
      <PrayGenerationOverlay
        visible={overlayVisible}
        phase={overlayPhase}
        rayVariant={transitionRayVariant}
        primaryColor={overlayPrimary}
        textColor={overlayText}
        center={transitionCenter}
        loadingMessages={stepFiveLoadingMessages}
        onExpandComplete={onTransitionExpandComplete}
        onLoadingComplete={() => {
          if (screenFiveLoading) {
            setScreenFiveLoading(false);
            setScreenFiveReady(true);
          }
        }}
      />
      {step === 0 ? (
        <View style={[styles.zenShell, { paddingTop: insets.top, marginHorizontal: 0 }]}>
          <View style={[styles.zenTop, { backgroundColor: zenTop }]} />
          <View style={[styles.zenBottom, { backgroundColor: zenBottom }]} />
          <View style={styles.zenContent}>
            <Animated.View style={introWordmarkAnim}>
              <AppText baseSize={11} style={[styles.wordmark, { color: theme.colors.mutedText }]}>
                PRAYFUL
              </AppText>
            </Animated.View>
            <Animated.View style={introTitleAnim}>
              <AppText baseSize={30} style={[styles.zenTitle, { color: theme.colors.text }]}>
                habit of prayer. {'\n'}heart of joy.
              </AppText>
            </Animated.View>
            <Animated.View style={introCtaAnim}>
              <OrganicOrbButton
                ref={beginOrbRef}
                wrapRef={beginOrbWrapRef}
                label="Begin"
                accessibilityLabel="Start"
                onPress={onBeginPress}
                accentColor={theme.colors.primary}
                labelColor={theme.colors.onPrimary}
                containerStyle={styles.startOrb}
              />
            </Animated.View>
          </View>
        </View>
      ) : null}

      {step >= 1 && step <= 3 ? (
        <View
          style={[
            styles.midFlow,
            isFloodStep || isStepFourInverted ? { backgroundColor: theme.colors.primary } : null,
          ]}
        >
          {step === 1 ? (
            <Animated.View style={[styles.stepTwoBuilder, sectionAnim]}>
              <GuidedPrayerMoodStep
                paddingTop={24 + insets.top}
                moodAccent={floodText}
                swipeHintColor={floodMuted}
                floodOrb={{ accent: theme.colors.onPrimary, label: theme.colors.primary }}
                selectedIndex={moodIndex}
                customMood={customMood}
                onIndexChange={setMoodIndex}
                onCustomMoodChange={setCustomMood}
                swipeHint={t('guidedPrayer.swipeHint')}
                continueLabel={t('guidedPrayer.continue')}
                onContinue={onStepTwoContinuePress}
                continueOrbRef={stepTwoOrbRef}
                continueOrbWrapRef={stepTwoOrbWrapRef}
                hintOpacity={stepTwoHintOpacity}
              />
            </Animated.View>
          ) : null}

          {step === 2 ? (
            <Animated.View style={[{ flex: 1 }, sectionAnim]}>
              <GuidedPrayerNeedTagsStep
                paddingTop={12 + insets.top}
                theme={theme}
                title={t('guidedPrayer.needTagsTitle')}
                maxHint={t('guidedPrayer.needTagsMaxHint')}
                tagDefinitions={GUIDED_PRAYER_NEED_TAGS}
                selectedNeedTags={selectedNeedTags}
                onToggleNeedTag={onToggleNeedTag}
                customNeedTags={customNeedTags}
                addingCustomTag={addingCustomTag}
                customTagDraft={customTagDraft}
                onCustomTagDraftChange={setCustomTagDraft}
                onStartAddCustom={() => {
                  if (selectedNeedTags.length >= 3) {
                    return;
                  }
                  setAddingCustomTag(true);
                }}
                onCustomTagSubmit={onCustomTagSubmit}
                addCustomLabel={t('guidedPrayer.addTag')}
                customPlaceholder={t('guidedPrayer.addTagPlaceholder')}
                onBack={() => setStep(1)}
                continueLabel={t('guidedPrayer.continue')}
                onContinue={onStepThreeContinuePress}
                continueOrbRef={stepThreeOrbRef}
                continueOrbWrapRef={stepThreeOrbWrapRef}
                showMaxTagWarning={selectedNeedTags.length >= 3}
              />
            </Animated.View>
          ) : null}

          {step === 3 ? (
            <Animated.View
              style={[styles.stepBlock, { paddingTop: 8 + insets.top, flex: 1 }, sectionAnim]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back"
                onPress={() => setStep(2)}
                style={({ pressed }) => [styles.stepFourBackArrow, { opacity: pressed ? 0.65 : 1 }]}
              >
                <AppText baseSize={30} style={{ color: stepFourText, lineHeight: 30 }}>
                  ‹
                </AppText>
              </Pressable>
              <AppText baseSize={22} style={[styles.stepTitle, { color: stepFourText }]}>
                What are you trying to get out of this app?
              </AppText>
              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{
                  paddingBottom: 8,
                  gap: 12,
                }}
                showsVerticalScrollIndicator
              >
                {STEP_FOUR_GOALS.map((goal) => {
                  const selected = selectedAppGoalIds.includes(goal.id);
                  return (
                    <Pressable
                      key={goal.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() =>
                        setSelectedAppGoalIds((prev) =>
                          prev.includes(goal.id)
                            ? prev.filter((id) => id !== goal.id)
                            : [...prev, goal.id]
                        )
                      }
                      style={({ pressed }) => [
                        styles.intentionCard,
                        {
                          borderColor: selected ? theme.colors.onPrimary : stepFourMuted,
                          backgroundColor: selected ? theme.colors.onPrimary : 'transparent',
                          opacity: pressed ? 0.88 : 1,
                        },
                      ]}
                    >
                      <AppText
                        baseSize={18}
                        style={{
                          color: selected ? theme.colors.primary : stepFourText,
                          fontWeight: selected ? '700' : '600',
                        }}
                      >
                        {goal.label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <OrganicOrbButton
                ref={stepFourOrbRef}
                wrapRef={stepFourOrbWrapRef}
                label="Pray"
                accessibilityLabel="Pray"
                onPress={onStepFourContinuePress}
                accentColor={theme.colors.onPrimary}
                labelColor={theme.colors.primary}
                disabled={selectedAppGoalIds.length === 0}
                rayReachMultiplier={2.2}
                containerStyle={styles.stepFourOrb}
              />
            </Animated.View>
          ) : null}

          {step > 3 ? (
            <Animated.View
              style={[
                styles.footerRow,
                { paddingBottom: Math.max(insets.bottom, 20), paddingHorizontal: 24 },
                isFloodStep ? { borderTopColor: `${theme.colors.onPrimary}3A` } : null,
                sectionAnim,
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back"
                onPress={() => setStep((s) => (s <= 1 ? 0 : s - 1))}
                style={({ pressed }) => [styles.backGhost, { opacity: pressed ? 0.7 : 1 }]}
              >
                <AppText
                  baseSize={16}
                  style={{
                    color: isFloodStep ? floodText : theme.colors.primary,
                    fontWeight: '600',
                  }}
                >
                  Back
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Continue"
                onPress={goNext}
                disabled={step === 1 && moodIndex === OTHER_MOOD_INDEX && !customMood.trim()}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  styles.footerPrimary,
                  {
                    backgroundColor: isFloodStep ? theme.colors.onPrimary : theme.colors.primary,
                    opacity:
                      pressed ||
                      (step === 1 && moodIndex === OTHER_MOOD_INDEX && !customMood.trim())
                        ? 0.55
                        : 1,
                  },
                ]}
              >
                <AppText
                  baseSize={16}
                  style={[primaryLabelStyle, isFloodStep ? { color: theme.colors.primary } : null]}
                >
                  Continue
                </AppText>
              </Pressable>
            </Animated.View>
          ) : null}
        </View>
      ) : null}

      {step === 4 ? (
        <Animated.ScrollView
          style={[{ flex: 1 }, sectionAnim]}
          contentContainerStyle={[
            styles.stepFiveContent,
            {
              paddingTop: 12 + insets.top,
              paddingBottom: 120 + Math.max(insets.bottom, 12),
            },
          ]}
          showsVerticalScrollIndicator={false}
          onScroll={onStepFiveScroll}
          scrollEventThrottle={16}
        >
          {screenFiveReady ? (
            <>
              {stepFivePayload ? (
                <StaticPrayerSteps
                  payload={stepFivePayload}
                  scrollY={scrollY}
                  prayerEntranceKey="onboarding-step-five-preview"
                  primaryColor={theme.colors.primary}
                  verseColor={theme.colors.primary}
                  inkColor={theme.colors.text}
                  mutedInk={theme.colors.mutedText}
                  baseFontPx={17}
                  surfaceBackgroundColor={theme.colors.background}
                />
              ) : (
                <AppText baseSize={15} tone="muted">
                  We couldn’t generate a preview just now, but your first prayer will be ready right
                  after sign in.
                </AppText>
              )}
              <View style={styles.stepFiveScrollTail} />
              <OrganicOrbButton
                label="Next"
                accessibilityLabel="Next"
                onPress={finishOnboardingToAuth}
                accentColor={theme.colors.primary}
                labelColor={theme.colors.onPrimary}
                containerStyle={styles.stepFiveNextOrb}
              />
            </>
          ) : (
            <View style={styles.stepFivePlaceholder} />
          )}
        </Animated.ScrollView>
      ) : null}

    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  zenShell: {
    flex: 1,
  },
  zenTop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: '52%',
  },
  zenBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '48%',
  },
  zenContent: {
    flex: 1,
    paddingHorizontal: 32,
    justifyContent: 'flex-end',
    paddingBottom: 132,
    gap: 16,
  },
  wordmark: {
    letterSpacing: 4,
    fontWeight: '600',
  },
  zenTitle: {
    fontWeight: '300',
    lineHeight: 42,
    letterSpacing: -0.5,
  },
  startOrb: {
    marginTop: -60,
    marginLeft: -60,
    alignItems: 'flex-start',
  },
  stepBlock: {
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  stepThreeBlock: {
    paddingHorizontal: 30,
    paddingBottom: 18,
  },
  stepTwoBuilder: {
    flex: 1,
    justifyContent: 'space-between',
  },
  stepTwoMoodSelector: {
    marginTop: 18,
  },
  stepTwoBottom: {
    gap: 0,
    marginTop: -12,
  },
  stepTwoOrb: {
    marginHorizontal: -24,
    marginBottom: 18,
  },
  stepTwoHint: {
    textAlign: 'center',
    letterSpacing: 0.25,
    marginTop: 0,
  },
  stepMeta: {
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  stepTitle: {
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 16,
    lineHeight: 32,
  },
  customMoodInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  intentionList: {
    gap: 12,
    marginTop: 8,
  },
  stepThreeContent: {
    gap: 18,
    paddingBottom: 20,
    paddingTop: 8,
  },
  stepThreeTagCloud: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 6,
    marginBottom: 8,
  },
  stepThreeTag: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  stepThreeAddTag: {
    borderStyle: 'dashed',
  },
  stepThreeAddTagInputWrap: {
    minWidth: 92,
  },
  stepThreeAddTagInput: {
    fontSize: 15,
    fontWeight: '600',
    minWidth: 60,
    textAlign: 'center',
    paddingVertical: 0,
  },
  stepThreeMaxHint: {
    textAlign: 'center',
    letterSpacing: 0.35,
    minHeight: 20,
    fontWeight: '600',
  },
  stepThreeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  stepThreeOrb: {
    marginHorizontal: -140,
    marginTop: 10,
    marginBottom: -8,
  },
  stepThreeBottom: {
    overflow: 'visible',
    paddingTop: 6,
    paddingBottom: 4,
  },
  stepFourOrb: {
    marginHorizontal: -38,
    marginTop: 8,
    marginBottom: 4,
  },
  stepFiveContent: {
    paddingHorizontal: 24,
    gap: 16,
  },
  stepFiveNextOrb: {
    marginHorizontal: -24,
    marginTop: 4,
  },
  stepFivePlaceholder: {
    flex: 1,
    minHeight: 360,
  },
  stepFiveScrollTail: {
    height: 120,
  },
  stepThreeBackArrow: {
    alignSelf: 'flex-start',
    marginLeft: -4,
    marginBottom: 6,
  },
  stepFourBackArrow: {
    alignSelf: 'flex-start',
    marginLeft: -4,
    marginBottom: 6,
  },
  intentionCard: {
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 4,
  },
  midFlow: {
    flex: 1,
  },
  primaryBtn: {
    minHeight: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  ghostBtn: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.08)',
    paddingTop: 14,
  },
  backGhost: {
    paddingVertical: 12,
    paddingRight: 16,
  },
  footerPrimary: {
    flex: 1,
    maxWidth: 220,
  },
});
