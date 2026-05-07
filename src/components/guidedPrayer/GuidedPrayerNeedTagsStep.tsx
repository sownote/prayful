import type { RefObject } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '../AppText';
import { OrganicOrbButton, type OrganicOrbButtonHandle } from '../OrganicOrbButton';
import type { AppTheme } from '../../theme';

export type GuidedPrayerNeedTagsStepProps = {
  paddingTop: number;
  theme: AppTheme;
  title: string;
  maxHint: string;
  tagDefinitions: readonly { id: string; label: string }[];
  selectedNeedTags: string[];
  onToggleNeedTag: (id: string) => void;
  customNeedTags: string[];
  addingCustomTag: boolean;
  customTagDraft: string;
  onCustomTagDraftChange: (text: string) => void;
  onStartAddCustom: () => void;
  onCustomTagSubmit: () => void;
  addCustomLabel: string;
  customPlaceholder: string;
  onBack: () => void;
  continueLabel: string;
  continueA11y?: string;
  onContinue: () => void;
  continueOrbRef: RefObject<OrganicOrbButtonHandle | null>;
  continueOrbWrapRef: RefObject<View | null>;
  rayReachMultiplier?: number;
  showMaxTagWarning: boolean;
};

export function GuidedPrayerNeedTagsStep({
  paddingTop,
  theme,
  title,
  maxHint,
  tagDefinitions,
  selectedNeedTags,
  onToggleNeedTag,
  customNeedTags,
  addingCustomTag,
  customTagDraft,
  onCustomTagDraftChange,
  onStartAddCustom,
  onCustomTagSubmit,
  addCustomLabel,
  customPlaceholder,
  onBack,
  continueLabel,
  continueA11y,
  onContinue,
  continueOrbRef,
  continueOrbWrapRef,
  rayReachMultiplier = 2.4,
  showMaxTagWarning,
}: GuidedPrayerNeedTagsStepProps) {
  return (
    <View style={[styles.root, { paddingTop, flex: 1 }]}>
      <View style={styles.topRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={onBack}
          style={({ pressed }) => [styles.backArrow, { opacity: pressed ? 0.65 : 1 }]}
        >
          <AppText baseSize={30} style={{ color: theme.colors.primary, lineHeight: 30 }}>
            ‹
          </AppText>
        </Pressable>
        <AppText
          baseSize={13}
          style={[
            styles.maxHint,
            { color: theme.colors.mutedText, opacity: showMaxTagWarning ? 1 : 0 },
          ]}
        >
          {maxHint}
        </AppText>
      </View>
      <AppText baseSize={26} style={[styles.title, { color: theme.colors.text }]}>
        {title}
      </AppText>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.tagCloud}>
          {tagDefinitions.map((tag) => {
            const selected = selectedNeedTags.includes(tag.id);
            return (
              <Pressable
                key={tag.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => onToggleNeedTag(tag.id)}
                style={({ pressed }) => [
                  styles.tag,
                  {
                    borderColor: selected ? theme.colors.primary : theme.colors.mutedText,
                    backgroundColor: selected ? theme.colors.primary : 'transparent',
                    transform: [{ scale: selected ? 1.05 : 1 }],
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <AppText
                  baseSize={15}
                  style={{
                    color: selected ? theme.colors.onPrimary : theme.colors.text,
                    fontWeight: '600',
                  }}
                >
                  {tag.label}
                </AppText>
              </Pressable>
            );
          })}
          {customNeedTags.map((tag) => {
            const selected = selectedNeedTags.includes(tag);
            return (
              <Pressable
                key={`custom-${tag}`}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => onToggleNeedTag(tag)}
                style={({ pressed }) => [
                  styles.tag,
                  {
                    borderColor: selected ? theme.colors.primary : theme.colors.mutedText,
                    backgroundColor: selected ? theme.colors.primary : 'transparent',
                    transform: [{ scale: selected ? 1.05 : 1 }],
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <AppText
                  baseSize={15}
                  style={{
                    color: selected ? theme.colors.onPrimary : theme.colors.text,
                    fontWeight: '600',
                  }}
                >
                  {tag}
                </AppText>
              </Pressable>
            );
          })}
          {addingCustomTag ? (
            <View
              style={[
                styles.tag,
                styles.addTagInputWrap,
                { borderColor: theme.colors.primary },
              ]}
            >
              <TextInput
                value={customTagDraft}
                onChangeText={(value) =>
                  onCustomTagDraftChange(value.trimStart().split(/\s+/)[0] ?? '')
                }
                placeholder={customPlaceholder}
                placeholderTextColor={theme.colors.mutedText}
                style={[styles.addTagInput, { color: theme.colors.text }]}
                autoFocus
                maxLength={18}
                returnKeyType="done"
                onSubmitEditing={onCustomTagSubmit}
                onBlur={onCustomTagSubmit}
              />
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={addCustomLabel}
              onPress={onStartAddCustom}
              style={({ pressed }) => [
                styles.tag,
                styles.addTagDashed,
                {
                  borderColor: theme.colors.primary,
                  backgroundColor: `${theme.colors.primary}10`,
                  opacity: pressed || selectedNeedTags.length >= 3 ? 0.55 : 1,
                },
              ]}
            >
              <AppText baseSize={16} style={{ color: theme.colors.primary, fontWeight: '700' }}>
                + {addCustomLabel}
              </AppText>
            </Pressable>
          )}
        </View>
      </ScrollView>
      <View style={styles.bottom}>
        <OrganicOrbButton
          ref={continueOrbRef}
          wrapRef={continueOrbWrapRef}
          label={continueLabel}
          accessibilityLabel={continueA11y ?? continueLabel}
          onPress={onContinue}
          accentColor={theme.colors.primary}
          labelColor={theme.colors.onPrimary}
          rayReachMultiplier={rayReachMultiplier}
          containerStyle={styles.orb}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingHorizontal: 30,
    paddingBottom: 18,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  backArrow: {
    alignSelf: 'flex-start',
    marginLeft: -4,
    marginBottom: 6,
  },
  maxHint: {
    textAlign: 'center',
    letterSpacing: 0.35,
    minHeight: 20,
    fontWeight: '600',
  },
  title: {
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 16,
    lineHeight: 32,
  },
  scrollContent: {
    gap: 18,
    paddingBottom: 20,
    paddingTop: 8,
  },
  tagCloud: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 6,
    marginBottom: 8,
  },
  tag: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  addTagDashed: {
    borderStyle: 'dashed',
  },
  addTagInputWrap: {
    minWidth: 92,
  },
  addTagInput: {
    fontSize: 15,
    fontWeight: '600',
    minWidth: 60,
    textAlign: 'center',
    paddingVertical: 0,
  },
  bottom: {
    overflow: 'visible',
    paddingTop: 6,
    paddingBottom: 4,
  },
  orb: {
    marginHorizontal: -140,
    marginTop: 10,
    marginBottom: -8,
  },
});
