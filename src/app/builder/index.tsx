import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppScreen } from '../../components/AppScreen';
import { GuidedPrayerMoodStep } from '../../components/guidedPrayer/GuidedPrayerMoodStep';
import { GuidedPrayerNeedTagsStep } from '../../components/guidedPrayer/GuidedPrayerNeedTagsStep';
import { PrayGenerationOverlay } from '../../components/PrayGenerationOverlay';
import type { OrganicOrbButtonHandle } from '../../components/OrganicOrbButton';
import { MOOD_LABELS, OTHER_MOOD_INDEX } from '../../constants/moodPaths';
import { GUIDED_PRAYER_NEED_TAGS } from '../../constants/guidedPrayerNeedTags';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAppStore } from '../../hooks/useAppStore';
import { buildDailyPrayerLiturgy, liturgyToPlainText } from '../../logic/dailyPrayerGenerator';
import {
  heartLineFromNeedTags,
  intentionFromNeedTagSelection,
} from '../../logic/guidedPrayerSelection';
import {
  getPrayerGroupDisplayLabel,
  normalizePrayerGroups,
} from '../../logic/prayerRequestGroups';
import { intentionToRecipe } from '../../logic/onboardingPrayerPreview';
import { materializeStaticPrayer } from '../../logic/staticPrayerBuild';
import type { DailyPrayer, PrayerRecipeKey, SituationCategory } from '../../types';

function getCurrentDate() {
  return new Date().toISOString().split('T')[0];
}

function firstSearchParam(v: string | string[] | undefined): string | undefined {
  if (v == null) {
    return undefined;
  }
  return Array.isArray(v) ? v[0] : v;
}

type BuilderOverlay =
  | { kind: 'idle' }
  | { kind: 'moodToTags'; center: { x: number; y: number }; rayVariant: number }
  | {
      kind: 'generate';
      phase: 'expanding' | 'loading';
      center: { x: number; y: number };
      rayVariant: number;
    };

export default function BuilderScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const params = useLocalSearchParams<{ prayerRequestId?: string }>();
  const prayerRequestId = firstSearchParam(params.prayerRequestId);
  const userProfile = useAppStore((state) => state.userProfile);
  const setLastPrayerGenerated = useAppStore((state) => state.setLastPrayerGenerated);
  const setPrayerRevealInverted = useAppStore((state) => state.setPrayerRevealInverted);
  const upsertDailyPrayer = useAppStore((state) => state.upsertDailyPrayer);
  const updateUserProfile = useAppStore((state) => state.updateUserProfile);

  const [builderStep, setBuilderStep] = useState<0 | 1>(0);
  const [overlay, setOverlay] = useState<BuilderOverlay>({ kind: 'idle' });

  const [selectedMoodIndex, setSelectedMoodIndex] = useState(
    Math.max(0, Math.min(MOOD_LABELS.length - 1, userProfile.lastMoodIndex ?? 0))
  );
  const [customMood, setCustomMood] = useState(userProfile.lastCustomMood ?? '');
  const [selectedNeedTags, setSelectedNeedTags] = useState<string[]>([]);
  const [customNeedTags, setCustomNeedTags] = useState<string[]>([]);
  const [addingCustomTag, setAddingCustomTag] = useState(false);
  const [customTagDraft, setCustomTagDraft] = useState('');
  const [requestPrefill, setRequestPrefill] = useState('');

  const [isGenerating, setIsGenerating] = useState(false);

  const moodOrbRef = useRef<OrganicOrbButtonHandle>(null);
  const moodOrbWrapRef = useRef<View>(null);
  const tagsOrbRef = useRef<OrganicOrbButtonHandle>(null);
  const tagsOrbWrapRef = useRef<View>(null);
  const nextRayRef = useRef(0);
  const pendingPrayerRef = useRef<{
    date: string;
    prayer: DailyPrayer;
    profileUpdates: {
      lastMoodIndex: number;
      lastCustomMood?: string;
      lastSituation?: SituationCategory;
      onboardingFirstRecipeKey?: PrayerRecipeKey;
    };
  } | null>(null);

  const stepTwoHintOpacity = useRef(new Animated.Value(1)).current;

  const activeFeeling =
    selectedMoodIndex === OTHER_MOOD_INDEX ? customMood.trim() : MOOD_LABELS[selectedMoodIndex];

  const loadingMessages = useMemo(() => {
    const raw = t('builder.loadingSteps', { returnObjects: true });
    return Array.isArray(raw) ? (raw as string[]) : [];
  }, [t]);

  useEffect(() => {
    if (builderStep !== 0) {
      stepTwoHintOpacity.setValue(1);
      return;
    }
    Animated.timing(stepTwoHintOpacity, {
      toValue: selectedMoodIndex === 0 ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [builderStep, selectedMoodIndex, stepTwoHintOpacity]);

  const onExpandComplete = useCallback(() => {
    setOverlay((prev) => {
      if (prev.kind === 'moodToTags') {
        setBuilderStep(1);
        return { kind: 'idle' };
      }
      if (prev.kind === 'generate' && prev.phase === 'expanding') {
        return { ...prev, phase: 'loading' };
      }
      return prev;
    });
  }, []);

  const onLoadingComplete = useCallback(() => {
    const pending = pendingPrayerRef.current;
    pendingPrayerRef.current = null;
    if (!pending) {
      setOverlay({ kind: 'idle' });
      setIsGenerating(false);
      return;
    }
    upsertDailyPrayer(pending.prayer);
    updateUserProfile(pending.profileUpdates);
    setLastPrayerGenerated(pending.date);
    setPrayerRevealInverted(true);
    setOverlay({ kind: 'idle' });
    setIsGenerating(false);
    router.replace('/prayer');
  }, [setLastPrayerGenerated, setPrayerRevealInverted, updateUserProfile, upsertDailyPrayer]);

  /** Entry only: if today’s prayer is already stored, leave builder — unless interceding for a saved request. */
  useEffect(() => {
    if (prayerRequestId) {
      return;
    }
    const today = getCurrentDate();
    const hasTodaysPrayer = useAppStore
      .getState()
      .dailyPrayers.some((p) => p.date === today);
    if (hasTodaysPrayer) {
      router.replace('/(tabs)');
    }
  }, [prayerRequestId]);

  /** Prefill context from intercession request */
  useEffect(() => {
    if (!prayerRequestId) {
      setRequestPrefill('');
      return;
    }
    const req = useAppStore.getState().prayerList.find((p) => p.id === prayerRequestId);
    if (!req || req.isDeleted) {
      return;
    }
    const parts: string[] = [];
    if (req.targetName) {
      parts.push(`Praying for ${req.targetName}`);
    }
    if (req.requestDetails) {
      parts.push(req.requestDetails);
    }
    const tags = normalizePrayerGroups(req.groups ?? []);
    if (tags.length > 0) {
      parts.push(`(${tags.map((tag) => getPrayerGroupDisplayLabel(tag, t)).join(', ')})`);
    }
    setRequestPrefill(parts.join('\n'));
  }, [prayerRequestId, t]);

  const buildPrayerPayload = useCallback(() => {
    const date = getCurrentDate();
    const intention = intentionFromNeedTagSelection(selectedNeedTags);
    const recipeKey = intentionToRecipe(intention);
    const tagHeart = heartLineFromNeedTags(selectedNeedTags);
    const trimmedHeart = [tagHeart, requestPrefill].filter(Boolean).join('\n\n').trim();

    const snippetParts: string[] = [];
    if (activeFeeling.length > 0) {
      snippetParts.push(t('builder.feelingSnippet', { feeling: activeFeeling }));
    }
    if (trimmedHeart.length > 0) {
      snippetParts.push(t('builder.heartSnippet', { heart: trimmedHeart }));
    }
    const snippet = snippetParts.join(' ').trim();

    let prayerPayload: DailyPrayer;
    const staticResult = materializeStaticPrayer(
      activeFeeling,
      trimmedHeart,
      userProfile.language,
      recipeKey
    );

    if (staticResult) {
      const { content, staticPrayer } = staticResult;
      prayerPayload = {
        id: `daily-${date}`,
        date,
        feeling: activeFeeling || 'General',
        situation: staticPrayer.category,
        content,
        staticPrayer,
        scriptures: [],
        isSaved: false,
      };
    } else {
      const liturgy = buildDailyPrayerLiturgy(snippet || undefined, `${date}-${snippet}`);
      const content = liturgyToPlainText(liturgy);
      prayerPayload = {
        id: `daily-${date}`,
        date,
        feeling: activeFeeling || 'General',
        content,
        liturgy,
        scriptures: [],
        isSaved: false,
      };
    }

    pendingPrayerRef.current = {
      date,
      prayer: prayerPayload,
      profileUpdates: {
        lastMoodIndex: selectedMoodIndex,
        lastCustomMood: selectedMoodIndex === OTHER_MOOD_INDEX ? customMood.trim() : undefined,
        lastSituation: undefined,
        onboardingFirstRecipeKey: recipeKey,
      },
    };
  }, [
    activeFeeling,
    customMood,
    requestPrefill,
    selectedMoodIndex,
    selectedNeedTags,
    t,
    userProfile.language,
  ]);

  const startTagsToGenerateOverlay = useCallback(() => {
    if (isGenerating || overlay.kind !== 'idle') {
      return;
    }
    buildPrayerPayload();
    tagsOrbRef.current?.stopAmbientAnimations();
    setIsGenerating(true);

    const startExpand = (cx: number, cy: number) => {
      const rayVariant = nextRayRef.current % 3;
      nextRayRef.current += 1;
      setOverlay({
        kind: 'generate',
        phase: 'expanding',
        center: { x: cx, y: cy },
        rayVariant,
      });
    };

    if (tagsOrbWrapRef.current) {
      tagsOrbWrapRef.current.measureInWindow((x, y, w, h) => {
        startExpand(x + w / 2, y + h / 2);
      });
    } else {
      const { width: W, height: H } = Dimensions.get('window');
      startExpand(W / 2, H * 0.72);
    }
  }, [buildPrayerPayload, isGenerating, overlay.kind]);

  const onMoodContinuePress = useCallback(() => {
    if (overlay.kind !== 'idle') {
      return;
    }
    if (selectedMoodIndex === OTHER_MOOD_INDEX && !customMood.trim()) {
      return;
    }
    moodOrbRef.current?.stopAmbientAnimations();

    const startExpand = (cx: number, cy: number) => {
      const rayVariant = nextRayRef.current % 3;
      nextRayRef.current += 1;
      setOverlay({
        kind: 'moodToTags',
        center: { x: cx, y: cy },
        rayVariant,
      });
    };

    if (moodOrbWrapRef.current) {
      moodOrbWrapRef.current.measureInWindow((x, y, w, h) => {
        startExpand(x + w / 2, y + h / 2);
      });
    } else {
      const { width: W, height: H } = Dimensions.get('window');
      startExpand(W / 2, H * 0.72);
    }
  }, [customMood, overlay.kind, selectedMoodIndex]);

  const onToggleNeedTag = useCallback((id: string) => {
    setSelectedNeedTags((prev) => {
      if (prev.includes(id)) {
        return prev.filter((entry) => entry !== id);
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, id];
    });
  }, []);

  const onCustomTagSubmit = useCallback(() => {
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
  }, [customTagDraft]);

  const overlayVisible = overlay.kind !== 'idle';
  const overlayPhase: 'expanding' | 'loading' | null =
    overlay.kind === 'idle'
      ? null
      : overlay.kind === 'moodToTags'
        ? 'expanding'
        : overlay.phase;
  const overlayCenter = overlay.kind === 'idle' ? null : overlay.center;
  const overlayRayVariant = overlay.kind === 'idle' ? 0 : overlay.rayVariant;

  const overlayPrimary =
    overlay.kind === 'moodToTags' ? theme.colors.onPrimary : theme.colors.primary;
  const overlayText =
    overlay.kind === 'moodToTags' ? theme.colors.primary : theme.colors.background;

  return (
    <AppScreen style={styles.screen}>
      <PrayGenerationOverlay
        visible={overlayVisible}
        phase={overlayPhase}
        rayVariant={overlayRayVariant}
        primaryColor={overlayPrimary}
        textColor={overlayText}
        center={overlayCenter}
        loadingMessages={loadingMessages}
        onExpandComplete={onExpandComplete}
        onLoadingComplete={onLoadingComplete}
      />

      {builderStep === 0 ? (
        <View style={[styles.floodShell, { backgroundColor: theme.colors.primary }]}>
          <GuidedPrayerMoodStep
            paddingTop={24 + insets.top}
            moodAccent={theme.colors.onPrimary}
            swipeHintColor={`${theme.colors.onPrimary}B8`}
            floodOrb={{ accent: theme.colors.onPrimary, label: theme.colors.primary }}
            selectedIndex={selectedMoodIndex}
            customMood={customMood}
            onIndexChange={setSelectedMoodIndex}
            onCustomMoodChange={setCustomMood}
            swipeHint={t('guidedPrayer.swipeHint')}
            continueLabel={t('guidedPrayer.continue')}
            onContinue={onMoodContinuePress}
            continueOrbRef={moodOrbRef}
            continueOrbWrapRef={moodOrbWrapRef}
            hintOpacity={stepTwoHintOpacity}
          />
        </View>
      ) : (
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
          onBack={() => setBuilderStep(0)}
          continueLabel={t('ui.pray')}
          continueA11y={t('builder.startPrayingA11y')}
          onContinue={startTagsToGenerateOverlay}
          continueOrbRef={tagsOrbRef}
          continueOrbWrapRef={tagsOrbWrapRef}
          showMaxTagWarning={selectedNeedTags.length >= 3}
        />
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  floodShell: {
    flex: 1,
  },
});
