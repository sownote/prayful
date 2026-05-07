import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppText } from './AppText';
import { useAppTheme } from '../hooks/useAppTheme';

export type SignInRequiredModalProps = {
  visible: boolean;
  onClose: () => void;
  /** Overrides default title from i18n `authGate.title`. */
  title?: string;
  /** Overrides default body from i18n `authGate.bodyDefault`. */
  message?: string;
};

export function SignInRequiredModal({
  visible,
  onClose,
  title,
  message,
}: SignInRequiredModalProps) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

  const onSignIn = () => {
    onClose();
    router.push('/auth/');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('authGate.dismissBackdropA11y')}
          onPress={onClose}
          style={[styles.backdrop, StyleSheet.absoluteFillObject]}
        />
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.mutedText + '55',
            },
          ]}
          accessibilityLabel={title ?? t('authGate.title')}
        >
          <AppText baseSize={20} style={[styles.title, { color: theme.colors.text }]}>
            {title ?? t('authGate.title')}
          </AppText>
          <AppText baseSize={15} style={[styles.body, { color: theme.colors.text }]}>
            {message ?? t('authGate.bodyDefault')}
          </AppText>
          <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 4) }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('authGate.notNow')}
              onPress={onClose}
              style={({ pressed }) => [
                styles.secondaryBtn,
                {
                  borderColor: theme.colors.mutedText,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <AppText baseSize={16} style={{ color: theme.colors.text, fontWeight: '600' }}>
                {t('authGate.notNow')}
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('authGate.signInCta')}
              onPress={onSignIn}
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor: theme.colors.primary,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <AppText baseSize={16} style={{ color: theme.colors.onPrimary, fontWeight: '600' }}>
                {t('authGate.signInCta')}
              </AppText>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  backdrop: {
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 22,
    maxWidth: 400,
    alignSelf: 'center',
    width: '100%',
  },
  title: {
    fontWeight: '700',
    marginBottom: 10,
  },
  body: {
    lineHeight: 22,
    marginBottom: 20,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 10,
  },
  secondaryBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
