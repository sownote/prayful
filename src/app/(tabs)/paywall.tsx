import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppScreen } from '../../components/AppScreen';
import { AppText } from '../../components/AppText';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAppStore } from '../../hooks/useAppStore';
import { ENTITLEMENT_CATALOG } from '../../paywall/catalog';
import { restorePurchases } from '../../paywall/billingService';

export default function PaywallScreen() {
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const updateUserProfile = useAppStore((state) => state.updateUserProfile);
  const isPremium = useAppStore((state) => state.userProfile.isPremium);
  const [busy, setBusy] = useState(false);

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/settings');
    }
  };

  const onRestore = async () => {
    try {
      setBusy(true);
      const info = await restorePurchases();
      if (info && Object.keys(info.entitlements.active).length > 0) {
        updateUserProfile({ isPremium: true });
        Alert.alert('Restored', 'Your premium access has been restored.');
      } else {
        Alert.alert('No active purchases', 'No active subscriptions were found to restore.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen style={styles.screen}>
      <View style={[styles.navRow, { paddingTop: Math.max(insets.top, 12) }]}>
        <Pressable onPress={goBack} style={({ pressed }) => [styles.backHit, { opacity: pressed ? 0.55 : 1 }]}>
          <AppText baseSize={17} tone="primary" style={styles.backChevron}>
            ‹
          </AppText>
          <AppText baseSize={17} tone="primary" style={styles.backLabel}>
            Back
          </AppText>
        </Pressable>
      </View>
      <AppText baseSize={30} style={[styles.title, { color: theme.colors.text }]}>
        Prayer App Premium
      </AppText>
      <AppText baseSize={15} tone="muted">
        Unlock advanced collaboration, realtime updates, and premium focus tools.
      </AppText>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.catalog}>
        {ENTITLEMENT_CATALOG.map((entry) => (
          <View key={entry.key} style={[styles.card, { borderColor: theme.colors.mutedText }]}>
            <AppText baseSize={16} style={{ color: theme.colors.text, fontWeight: '700' }}>
              {entry.title}
            </AppText>
            <AppText baseSize={13} tone="muted">
              {entry.description}
            </AppText>
          </View>
        ))}
      </ScrollView>
      <View style={styles.footer}>
        <Pressable
          onPress={() => updateUserProfile({ isPremium: true })}
          disabled={busy}
          style={({ pressed }) => [
            styles.buttonPrimary,
            { backgroundColor: theme.colors.primary, opacity: pressed || busy ? 0.88 : 1 },
          ]}
        >
          <AppText baseSize={16} style={{ color: theme.colors.onPrimary, fontWeight: '700' }}>
            {isPremium ? 'Premium Active' : 'Start Premium'}
          </AppText>
        </Pressable>
        <Pressable
          onPress={onRestore}
          disabled={busy}
          style={({ pressed }) => [styles.buttonSecondary, { opacity: pressed || busy ? 0.65 : 1 }]}
        >
          <AppText baseSize={14} style={{ color: theme.colors.primary, fontWeight: '600' }}>
            Restore Purchases
          </AppText>
        </Pressable>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 24, paddingBottom: 18 },
  navRow: { marginHorizontal: -4, marginBottom: 8 },
  backHit: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 8, paddingRight: 12 },
  backChevron: { fontSize: 28, lineHeight: 32, marginTop: -2, fontWeight: '400' },
  backLabel: { fontWeight: '600' },
  title: { fontWeight: '700', marginBottom: 6 },
  scroll: { flex: 1, marginTop: 12 },
  catalog: { gap: 10, paddingBottom: 18 },
  card: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 4 },
  footer: { gap: 8 },
  buttonPrimary: {
    minHeight: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSecondary: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
