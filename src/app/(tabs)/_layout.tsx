import { Stack } from 'expo-router';

/**
 * Main app stack (no bottom tab bar). Home is a scroll of sections; other routes push on top.
 */
export default function MainStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: 'transparent' },
      }}
    />
  );
}
