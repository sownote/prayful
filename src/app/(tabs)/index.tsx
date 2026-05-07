import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppScreen } from '../../components/AppScreen';
import { AppText } from '../../components/AppText';
import { SignInRequiredModal } from '../../components/SignInRequiredModal';
import { ThemePickerIconButton, ThemePickerSheet } from '../../components/ThemePreviewChip';
import { OrganicOrbButton } from '../../components/OrganicOrbButton';
import { encodePrayerGroupSlug } from '../../constants/prayerGroupSlug';
import {
  getPrayerGroupDisplayLabel,
  isPersonalPrayerGroup,
  normalizePrayerGroups,
  PERSONAL_PRAYER_GROUP_KEY,
} from '../../logic/prayerRequestGroups';
import { useAppStore } from '../../hooks/useAppStore';
import { useAppTheme } from '../../hooks/useAppTheme';

/** Wide enough for “PRAYERS” / localized labels on one line at default dynamic type. */
const TILE_SIZE = 120;
const TILE_RADIUS = 20;
/** Matches headings / hero; card rows use this plus safe-area insets so tiles align but still scroll with edge peek. */
const SECTION_HORIZONTAL_GUTTER = 20;

function greetingBucket(): 'morning' | 'afternoon' | 'evening' | 'night' {
  const hour = new Date().getHours();
  if (hour < 12) {
    return 'morning';
  }
  if (hour < 17) {
    return 'afternoon';
  }
  if (hour < 21) {
    return 'evening';
  }
  return 'night';
}

export default function HomeScreen() {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const dailyPrayers = useAppStore((state) => state.dailyPrayers);
  const today = new Date().toISOString().split('T')[0];
  const todaysPrayer = dailyPrayers.find((p) => p.date === today) ?? null;
  /** Today’s prayer exists in storage — do not also require lastPrayerGeneratedAt (can drift after sign-out / migration). */
  const hasPrayedToday = todaysPrayer !== null;
  const prayerList = useAppStore((state) => state.prayerList);
  const userProfile = useAppStore((state) => state.userProfile);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const setPrayerRevealInverted = useAppStore((state) => state.setPrayerRevealInverted);

  const showThemePickerOnHome = userProfile.showThemePickerOnHome !== false;

  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [signInModalMessage, setSignInModalMessage] = useState<string | undefined>(undefined);

  const tileRowContentStyle = useMemo(
    () => [
      styles.tileRow,
      {
        paddingLeft: insets.left + SECTION_HORIZONTAL_GUTTER,
        paddingRight: insets.right + SECTION_HORIZONTAL_GUTTER,
      },
    ],
    [insets.left, insets.right]
  );

  const displayName = userProfile.displayName?.trim() || 'Friend';

  const heroTopPad = Math.max(insets.top, 10);
  /** Reserves space so the orb sits below wordmark + two-line greeting (overlay is absolute). */
  const homeHeroReservedHeight = heroTopPad + 56 + 6 + 92;

  const heroGreeting = useMemo(() => {
    const bucket = greetingBucket();
    const line = t(`home.greetingLine.${bucket}`);
    return t('home.greetingNamed', { line, name: displayName });
  }, [t, displayName]);

  const activePrivateRequests = useMemo(
    () =>
      prayerList
        .filter((item) => !item.isDeleted && !item.isAnswered && !item.isPublic)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [prayerList]
  );

  /** Distinct group keys for private active requests (empty tags bucket as Personal). */
  const prayerRequestGroupKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const item of activePrivateRequests) {
      const tags = normalizePrayerGroups(item.groups ?? []);
      if (tags.length === 0) {
        keys.add(PERSONAL_PRAYER_GROUP_KEY);
      } else {
        for (const g of tags) {
          keys.add(g);
        }
      }
    }
    return Array.from(keys).sort((a, b) => {
      if (isPersonalPrayerGroup(a) && !isPersonalPrayerGroup(b)) {
        return -1;
      }
      if (!isPersonalPrayerGroup(a) && isPersonalPrayerGroup(b)) {
        return 1;
      }
      return a.localeCompare(b);
    });
  }, [activePrivateRequests]);

  const startOpenTodaysPrayer = () => {
    if (!todaysPrayer) {
      return;
    }
    setPrayerRevealInverted(true);
    router.push(`/prayer?id=${encodeURIComponent(todaysPrayer.id)}`);
  };

  const onTodaysPrayerPress = () => {
    if (!hasPrayedToday) {
      router.push('/builder');
      return;
    }
    startOpenTodaysPrayer();
  };

  const requireSignIn = (message?: string) => {
    setSignInModalMessage(message);
    setSignInModalOpen(true);
  };

  const ink = theme.colors.text;
  const mutedInk = theme.colors.mutedText;
  const tileBg = theme.colors.primary;
  const tileInk = theme.colors.background;

  const renderTile = (label: string, onPress?: () => void, key?: string) => (
    <Pressable
      key={key ?? label}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.tile,
        {
          backgroundColor: tileBg,
          opacity: !onPress ? 0.45 : pressed ? 0.85 : 1,
        },
      ]}
    >
      <AppText
        baseSize={14}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.68}
        style={[styles.tileLabel, { color: tileInk }]}
        maxFontSizeMultiplier={1.35}
      >
        {label}
      </AppText>
    </Pressable>
  );

  return (
    <AppScreen style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: 8,
            paddingBottom: 48 + insets.bottom,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.screenEdgeInset}>
          <View style={styles.homeHeroOrbShell}>
            <View style={{ height: homeHeroReservedHeight }} />
            <View style={styles.todaysOrbBlock}>
              <OrganicOrbButton
                label={t('home.todaysPrayerButton')}
                accentColor={theme.colors.primary}
                labelColor={theme.colors.background}
                accessibilityLabel={t('home.openPrayerA11y')}
                onPress={onTodaysPrayerPress}
                containerStyle={styles.orbSlotTight}
                alternateLogo={require('../../../assets/branding/logo.png')}
              />
            </View>
            <View
              pointerEvents="box-none"
              style={[
                styles.homeHeroOverRays,
                {
                  paddingTop: heroTopPad,
                  paddingRight: Math.max(insets.right, 0),
                },
              ]}
            >
              <View style={styles.homeWordmarkRow}>
                <AppText
                  baseSize={20}
                  style={[
                    styles.homeWordmark,
                    {
                      color: theme.colors.background,

                      opacity: 1,
                    },
                  ]}
                  maxFontSizeMultiplier={1.25}
                >
                  PRAYFUL
                </AppText>
                {showThemePickerOnHome ? (
                  <ThemePickerIconButton onPress={() => setThemePickerOpen(true)} />
                ) : (
                  <View style={styles.homeWordmarkRowSpacer} />
                )}
              </View>
              <AppText
                baseSize={32}
                style={[styles.heroGreeting, { color: ink }]}
                maxFontSizeMultiplier={1.25}
              >
                {heroGreeting}
              </AppText>
            </View>
          </View>
        </View>

        <View style={styles.sectionSpaced}>
          <View style={styles.sectionHeadGutter}>
            <View style={styles.sectionHeaderRow}>
              <AppText
                baseSize={13}
                style={[styles.sectionTitle, styles.sectionTitleFlex, { color: ink }]}
              >
                {t('home.sections.prayerRequest').toUpperCase()}
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.add')}
                onPress={() => router.push('/list')}
                style={({ pressed }) => [
                  styles.addPill,
                  { backgroundColor: tileBg, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <AppText baseSize={13} style={[styles.addPillText, { color: tileInk }]}>
                  {t('home.add').toUpperCase()}
                </AppText>
              </Pressable>
            </View>
            {activePrivateRequests.length === 0 ? (
              <AppText baseSize={14} style={{ color: mutedInk }}>
                {t('home.privateRequestsEmpty')}
              </AppText>
            ) : null}
          </View>
          {activePrivateRequests.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={tileRowContentStyle}
            >
              {prayerRequestGroupKeys.map((groupKey) => {
                const label = getPrayerGroupDisplayLabel(groupKey, t);
                const tileKey = groupKey;
                const nonPersonalGroup = !isPersonalPrayerGroup(groupKey);
                return renderTile(
                  label,
                  () => {
                    if (!isAuthenticated && nonPersonalGroup) {
                      requireSignIn(t('authGate.bodyGroup'));
                      return;
                    }
                    router.push(`/prayer-group/${encodePrayerGroupSlug(groupKey)}`);
                  },
                  tileKey
                );
              })}
            </ScrollView>
          ) : null}
        </View>

        <View style={styles.sectionSpaced}>
          <View style={styles.sectionHeadGutter}>
            <View style={styles.sectionHeaderRow}>
              <AppText
                baseSize={13}
                style={[styles.sectionTitle, styles.sectionTitleFlex, { color: ink }]}
              >
                {t('home.sections.publicPrayerRequest').toUpperCase()}
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.viewPublicA11y')}
                onPress={() =>
                  !isAuthenticated
                    ? requireSignIn(t('authGate.bodyViewPublic'))
                    : router.push('/public-prayer')
                }
                style={({ pressed }) => [
                  styles.addPill,
                  { backgroundColor: tileBg, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <AppText baseSize={13} style={[styles.addPillText, { color: tileInk }]}>
                  {t('home.viewPublic').toUpperCase()}
                </AppText>
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.askForPrayerA11y')}
              onPress={() =>
                !isAuthenticated
                  ? requireSignIn(t('authGate.bodyPublicPrayer'))
                  : router.push('/list?mode=public-self')
              }
              style={({ pressed }) => [
                styles.addPill,
                styles.publicAskForPrayerButton,
                { backgroundColor: tileBg, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <AppText baseSize={13} style={[styles.addPillText, { color: tileInk }]}>
                {t('home.askForPrayer').toUpperCase()}
              </AppText>
            </Pressable>
          </View>
        </View>

        <View style={styles.sectionSpaced}>
          <View style={styles.sectionHeadGutter}>
            <AppText baseSize={13} style={[styles.sectionTitle, { color: ink }]}>
              {t('home.sections.saved').toUpperCase()}
            </AppText>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={tileRowContentStyle}
          >
            {renderTile(t('home.savedTilePrayers').toUpperCase(), () =>
              router.push('/saved-prayers')
            )}
            {renderTile(t('home.savedTileVerses').toUpperCase(), () =>
              router.push('/saved-verses')
            )}
          </ScrollView>
        </View>

        <View style={styles.screenEdgeInset}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('home.sections.settings')}
            onPress={() => router.push('/settings')}
            style={({ pressed }) => [styles.settingsStrip, { opacity: pressed ? 0.65 : 1 }]}
          >
            <AppText baseSize={13} style={[styles.sectionTitle, { color: ink }]}>
              {t('home.sections.settings').toUpperCase()}
            </AppText>
            <AppText baseSize={22} style={{ color: theme.colors.primary }}>
              ›
            </AppText>
          </Pressable>
        </View>
      </ScrollView>
      {showThemePickerOnHome ? (
        <ThemePickerSheet
          visible={themePickerOpen}
          onRequestClose={() => setThemePickerOpen(false)}
        />
      ) : null}
      <SignInRequiredModal
        visible={signInModalOpen}
        message={signInModalMessage}
        onClose={() => {
          setSignInModalOpen(false);
          setSignInModalMessage(undefined);
        }}
      />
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
    gap: 44,
  },
  /** Standard horizontal gutter for hero and settings. */
  screenEdgeInset: {
    paddingHorizontal: SECTION_HORIZONTAL_GUTTER,
  },
  homeHeroOrbShell: {
    position: 'relative',
  },
  /**
   * Renders after the orb in the tree so it draws on top of ambient rays; absolute so rays
   * can sweep underneath visually without covering PRAYFUL / greeting.
   */
  homeHeroOverRays: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    gap: 6,
    zIndex: 10,
    elevation: 8,
  },
  homeWordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  homeWordmarkRowSpacer: {
    width: 44,
    height: 44,
  },
  homeWordmark: {
    letterSpacing: 4,
    fontWeight: '800',
  },
  /** Same horizontal gutter as screen edge, with spacing between title and empty-state lines. */
  sectionHeadGutter: {
    paddingHorizontal: SECTION_HORIZONTAL_GUTTER,
    gap: 14,
  },
  heroGreeting: {
    fontWeight: '700',
    letterSpacing: -0.6,
    lineHeight: 38,
    marginBottom: 0,
  },
  todaysOrbBlock: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: -4,
  },
  emptyNoPrayer: {
    marginTop: 4,
  },
  sectionSpaced: {
    gap: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionTitle: {
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  sectionTitleFlex: {
    flex: 1,
  },
  publicAskForPrayerButton: {
    alignSelf: 'flex-start',
  },
  addPill: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addPillText: {
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  orbSlotTight: {
    marginTop: 0,
    paddingTop: 0,
    paddingBottom: 0,
  },
  tileRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
    paddingVertical: 2,
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: TILE_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  tileLabel: {
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.15,
    width: '100%',
    lineHeight: 20,
  },
  settingsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 4,
  },
});
