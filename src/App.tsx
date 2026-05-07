import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from './components/PrimaryButton';
import { useAppStore } from './hooks/useAppStore';
import { useAppTheme } from './hooks/useAppTheme';

export default function App() {
  const theme = useAppTheme();
  const hasHydrated = useAppStore((state) => state._hasHydrated);
  const refreshDailySeed = useAppStore((state) => state.refreshDailySeed);

  useEffect(() => {
    if (hasHydrated) {
      refreshDailySeed();
    }
  }, [hasHydrated, refreshDailySeed]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.colors.background }]}>
      <View style={styles.container}>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: theme.colors.text, fontSize: theme.typography.title }]}
        >
          Prayer App
        </Text>
        <PrimaryButton label="Start Praying" onPress={() => undefined} />
      </View>
      <StatusBar style="dark" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 20,
  },
  title: {
    fontWeight: '700',
  },
});
