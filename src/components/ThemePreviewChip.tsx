import { useMemo } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { useAppTheme } from '../hooks/useAppTheme';
import { useAppStore } from '../hooks/useAppStore';
import { DAILY_PALETTE, PALETTE_DAY_COUNT } from '../theme/palette';
import { generateThemeColors } from '../theme/themeEngine';
import { AppText } from './AppText';

/**
 * White-label hooks: swap the icon name (Ionicons); a11y uses i18n `themePicker.controlA11y`.
 */
export const THEME_PICKER_BRAND_ICON = 'color-filter' as const;

const GRID_COLUMNS = 4;
const GRID_GAP = 16;
const SWATCH_SIZE_SCALE = 0.72;
const SWATCH_MIN = 38;

type GridItem = { kind: 'auto' } | { kind: 'palette'; index: number };

function SplitCircleSwatch({
  leftColor,
  rightColor,
  size,
  selected,
  interactive,
  onPress,
  accessibilityLabel,
}: {
  leftColor: string;
  rightColor: string;
  size: number;
  selected: boolean;
  interactive: boolean;
  onPress?: () => void;
  accessibilityLabel: string;
}) {
  const theme = useAppTheme();
  const half = size / 2;
  const idleBorder =
    theme.mode === 'dark' ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.12)';

  const inner = (
    <View style={[styles.swatchInnerClip, { width: size, height: size, borderRadius: size / 2 }]}>
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: half,
          height: size,
          backgroundColor: leftColor,
          borderTopLeftRadius: size / 2,
          borderBottomLeftRadius: size / 2,
        }}
      />
      <View
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          width: half,
          height: size,
          backgroundColor: rightColor,
          borderTopRightRadius: size / 2,
          borderBottomRightRadius: size / 2,
        }}
      />
    </View>
  );

  const check = selected ? (
    <View style={styles.checkOverlay} pointerEvents="none">
      <View style={styles.checkBubble}>
        <Ionicons name="checkmark" size={Math.round(size * 0.28)} color="#FFFFFF" />
      </View>
    </View>
  ) : null;

  if (!interactive) {
    return (
      <View
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.swatchOuter,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: idleBorder,
          },
        ]}
      >
        {inner}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.swatchOuter,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          opacity: pressed ? 0.92 : 1,
          borderWidth: selected ? 3 : StyleSheet.hairlineWidth,
          borderColor: selected ? theme.colors.text : idleBorder,
        },
      ]}
    >
      {inner}
      {check}
    </Pressable>
  );
}

export function ThemePickerIconButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const theme = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('themePicker.controlA11y')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: theme.colors.surface,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      <Ionicons name={THEME_PICKER_BRAND_ICON} size={22} color={theme.colors.primary} />
    </Pressable>
  );
}

export type ThemePickerSheetProps = {
  visible: boolean;
  onRequestClose: () => void;
};

export function ThemePickerSheet({ visible, onRequestClose }: ThemePickerSheetProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width: windowW, height: windowH } = useWindowDimensions();
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const theme = useAppTheme();
  const userProfile = useAppStore((state) => state.userProfile);
  const updateUserProfile = useAppStore((state) => state.updateUserProfile);
  const debugPaletteIndex = useAppStore((state) => state.debugPaletteIndex);
  const setDebugPaletteIndex = useAppStore((state) => state.setDebugPaletteIndex);

  const sheetInnerW = windowW - 40;
  const columnSlot =
    (sheetInnerW - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS;
  const swatchSize = Math.max(
    SWATCH_MIN,
    Math.floor(columnSlot * SWATCH_SIZE_SCALE)
  );

  const gridItems = useMemo((): GridItem[] => {
    const palette: GridItem[] = Array.from({ length: PALETTE_DAY_COUNT }, (_, i) => ({
      kind: 'palette' as const,
      index: i + 1,
    }));
    return [{ kind: 'auto' }, ...palette];
  }, []);

  const autoPair = useMemo(
    () => generateThemeColors(userProfile.themeSeed, isDarkMode, null),
    [userProfile.themeSeed, isDarkMode]
  );

  const invertEnabled = userProfile.themeInvertColors === true;

  const pickAuto = () => setDebugPaletteIndex(null);
  const pickPalette = (index: number) => setDebugPaletteIndex(index);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onRequestClose}
    >
      <View style={styles.modalRoot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('ui.cancel')}
          style={[styles.modalBackdrop, StyleSheet.absoluteFillObject]}
          onPress={onRequestClose}
        />
        <View
          style={[
            styles.modalSheet,
            {
              backgroundColor: theme.colors.background,
              paddingBottom: Math.max(insets.bottom, 16),
              maxHeight: Math.min(windowH * 0.92, 760),
            },
          ]}
        >
          <View style={[styles.modalGrabber, { backgroundColor: theme.colors.mutedText }]} />
          <AppText
            baseSize={20}
            style={[styles.gridTitle, { color: theme.colors.text }]}
            maxFontSizeMultiplier={1.2}
          >
            {t('themePicker.gridTitle')}
          </AppText>
          <AppText
            baseSize={13}
            style={[styles.modalSubtitle, { color: theme.colors.mutedText }]}
          >
            {t('themePicker.modalSubtitle')}
          </AppText>

          <ScrollView
            style={{ maxHeight: Math.min(windowH * 0.48, 420) }}
            contentContainerStyle={[styles.gridScroll, { paddingBottom: 8 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
          >
            <View style={[styles.grid, { width: sheetInnerW, gap: GRID_GAP }]}>
              {gridItems.map((item) => {
                if (item.kind === 'auto') {
                  return (
                    <View key="auto" style={[styles.gridCell, { width: columnSlot }]}>
                      <SplitCircleSwatch
                        leftColor={autoPair.background}
                        rightColor={autoPair.primary}
                        size={swatchSize}
                        selected={debugPaletteIndex === null}
                        interactive
                        onPress={pickAuto}
                        accessibilityLabel={t('themePicker.autoLabel')}
                      />
                      <AppText
                        baseSize={11}
                        style={[styles.cellCaption, { color: theme.colors.mutedText }]}
                        numberOfLines={1}
                      >
                        {t('themePicker.autoLabel')}
                      </AppText>
                    </View>
                  );
                }
                const pair = DAILY_PALETTE[item.index - 1];
                const selected = debugPaletteIndex === item.index;
                return (
                  <View
                    key={`p-${item.index}`}
                    style={[styles.gridCell, { width: columnSlot }]}
                  >
                    <SplitCircleSwatch
                      leftColor={pair.background}
                      rightColor={pair.primary}
                      size={swatchSize}
                      selected={selected}
                      interactive
                      onPress={() => pickPalette(item.index)}
                      accessibilityLabel={t('themePicker.themeLabel', { n: item.index })}
                    />
                  </View>
                );
              })}
            </View>
          </ScrollView>

          <View
            style={[
              styles.invertBlock,
              { borderTopColor: theme.colors.mutedText, backgroundColor: theme.colors.surface },
            ]}
          >
            <View style={styles.invertTextCol}>
              <AppText baseSize={16} style={{ color: theme.colors.text, fontWeight: '700' }}>
                {t('themePicker.invertLabel')}
              </AppText>
              <AppText baseSize={13} style={{ color: theme.colors.mutedText, marginTop: 4 }}>
                {t('themePicker.invertHint')}
              </AppText>
            </View>
            <Switch
              accessibilityRole="switch"
              accessibilityLabel={t('themePicker.invertLabel')}
              value={invertEnabled}
              onValueChange={(v) => updateUserProfile({ themeInvertColors: v })}
              trackColor={{ false: theme.colors.mutedText, true: theme.colors.primary }}
              thumbColor={theme.colors.background}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('ui.done')}
            onPress={onRequestClose}
            style={({ pressed }) => [
              styles.doneButton,
              {
                backgroundColor: theme.colors.primary,
                opacity: pressed ? 0.88 : 1,
              },
            ]}
          >
            <AppText baseSize={17} style={{ color: theme.colors.onPrimary, fontWeight: '700' }}>
              {t('ui.done')}
            </AppText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  chip: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalSheet: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  modalGrabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: 12,
    opacity: 0.35,
  },
  gridTitle: {
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  modalSubtitle: {
    marginTop: 6,
    marginBottom: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  gridScroll: {
    alignItems: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  gridCell: {
    alignItems: 'center',
  },
  cellCaption: {
    marginTop: 4,
    fontWeight: '600',
    textAlign: 'center',
  },
  swatchOuter: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchInnerClip: {
    overflow: 'hidden',
  },
  checkOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBubble: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  invertBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginHorizontal: -4,
  },
  invertTextCol: {
    flex: 1,
    minWidth: 0,
  },
  doneButton: {
    marginTop: 14,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
});
