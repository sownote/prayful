import { Text, type TextProps } from 'react-native';

import { useAppStore } from '../hooks/useAppStore';
import { useAppTheme } from '../hooks/useAppTheme';

type AppTextProps = TextProps & {
  baseSize?: number;
  tone?: 'default' | 'muted' | 'primary';
};

export function AppText({ baseSize = 16, tone = 'default', style, ...props }: AppTextProps) {
  const fontSize = useAppStore((state) => state.userProfile.fontSize);
  const theme = useAppTheme();
  const scale = fontSize / 16;

  const color =
    tone === 'muted'
      ? theme.colors.mutedText
      : tone === 'primary'
        ? theme.colors.primary
        : theme.colors.text;

  return (
    <Text
      maxFontSizeMultiplier={2}
      style={[
        {
          color,
          fontSize: Math.max(12, Math.round(baseSize * scale)),
          lineHeight: Math.max(18, Math.round(baseSize * scale * 1.45)),
        },
        style,
      ]}
      {...props}
    />
  );
}
