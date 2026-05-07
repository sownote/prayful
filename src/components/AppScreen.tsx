import { View, type ViewProps } from 'react-native';

import { useAppTheme } from '../hooks/useAppTheme';

export function AppScreen({ style, ...props }: ViewProps) {
  const theme = useAppTheme();

  return <View style={[{ flex: 1, backgroundColor: theme.colors.background }, style]} {...props} />;
}
