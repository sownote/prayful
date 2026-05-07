import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppScreen } from '../../components/AppScreen';
import { AppText } from '../../components/AppText';
import { useAppTheme } from '../../hooks/useAppTheme';

const DOCS = [
  {
    title: 'Privacy Policy',
    path: 'docs/compliance/privacy-policy.md',
  },
  {
    title: 'Terms of Service',
    path: 'docs/compliance/terms-of-service.md',
  },
  {
    title: 'Moderation Policy',
    path: 'docs/compliance/moderation-policy.md',
  },
  {
    title: 'Store Submission Checklist',
    path: 'docs/compliance/store-submission-checklist.md',
  },
];

export default function LegalScreen() {
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();

  return (
    <AppScreen style={styles.screen}>
      <View style={[styles.navRow, { paddingTop: Math.max(insets.top, 12) }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/settings'))}>
          <AppText baseSize={17} tone="primary">
            {'‹ Back'}
          </AppText>
        </Pressable>
      </View>
      <AppText baseSize={28} style={[styles.title, { color: theme.colors.text }]}>
        Legal & Compliance
      </AppText>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.stack}>
        {DOCS.map((doc) => (
          <View key={doc.path} style={[styles.card, { borderColor: theme.colors.mutedText }]}>
            <AppText baseSize={16} style={{ color: theme.colors.text, fontWeight: '700' }}>
              {doc.title}
            </AppText>
            <AppText baseSize={13} tone="muted">
              {doc.path}
            </AppText>
          </View>
        ))}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 24, paddingBottom: 20 },
  navRow: { marginBottom: 8 },
  title: { fontWeight: '700', marginBottom: 12 },
  scroll: { flex: 1 },
  stack: { gap: 10, paddingBottom: 20 },
  card: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 4 },
});
