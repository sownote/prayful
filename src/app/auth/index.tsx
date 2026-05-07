import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';
import { router } from 'expo-router';

import { AppScreen } from '../../components/AppScreen';
import { AppText } from '../../components/AppText';
import { OrganicOrbButton } from '../../components/OrganicOrbButton';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAppStore } from '../../hooks/useAppStore';
import { signInWithAppleNative } from '../../auth/appleSignIn';
import { confirmIdentityWithBiometrics } from '../../auth/biometricGate';
import { signInToSupabaseWithIdToken } from '../../auth/supabaseSession';
import { isSupabaseConfigured } from '../../data/supabase/client';

const APP_LOGO = require('../../../assets/branding/logo.png');

WebBrowser.maybeCompleteAuthSession();

type GoogleExtra = {
  googleIosClientId?: string;
  googleAndroidClientId?: string;
  googleWebClientId?: string;
};

function readGoogleConfig(): GoogleExtra {
  return (Constants.expoConfig?.extra ?? {}) as GoogleExtra;
}

export default function AuthScreen() {
  const theme = useAppTheme();
  const setAuthDeferred = useAppStore((state) => state.setAuthDeferred);
  const setAuthenticatedUser = useAppStore((state) => state.setAuthenticatedUser);
  const [busy, setBusy] = useState(false);

  const googleExtra = readGoogleConfig();
  const [request, response, promptAsync] = Google.useAuthRequest({
    iosClientId: googleExtra.googleIosClientId,
    androidClientId: googleExtra.googleAndroidClientId,
    webClientId: googleExtra.googleWebClientId,
  });

  const finalizeOAuthSession = useCallback(
    async (input: {
      provider: 'apple' | 'google';
      idToken: string;
      emailHint?: string;
      nameHint?: string;
    }) => {
      const bioOk = await confirmIdentityWithBiometrics();
      if (!bioOk) {
        Alert.alert('Not confirmed', 'Face ID or Touch ID was not confirmed.');
        return;
      }

      if (isSupabaseConfigured()) {
        const session = await signInToSupabaseWithIdToken({
          provider: input.provider,
          idToken: input.idToken,
        });
        if (session) {
          setAuthenticatedUser({
            authUserId: session.userId,
            email: session.email,
            displayName: session.displayName,
            sessionToken: session.accessToken,
            refreshToken: session.refreshToken,
          });
          router.replace('/paywall');
          return;
        }
        Alert.alert(
          'Sign-in incomplete',
          'Could not open a cloud session. Check Supabase Apple/Google providers and URL scheme.'
        );
        return;
      }

      const fallbackId = `${input.provider}-${input.idToken.slice(0, 24)}`;
      setAuthenticatedUser({
        authUserId: fallbackId,
        email: input.emailHint ?? '',
        displayName: input.nameHint?.trim() || 'Friend',
        sessionToken: input.idToken,
        refreshToken: null,
      });
      router.replace('/paywall');
    },
    [setAuthenticatedUser]
  );

  useEffect(() => {
    if (response?.type !== 'success') {
      return;
    }
    const idToken = response.authentication?.idToken;
    if (!idToken) {
      Alert.alert(
        'Google Sign-In',
        'No ID token returned. Check Google OAuth client IDs in app config.'
      );
      return;
    }
    void (async () => {
      setBusy(true);
      try {
        await finalizeOAuthSession({ provider: 'google', idToken });
      } finally {
        setBusy(false);
      }
    })();
  }, [response, finalizeOAuthSession]);

  const onApplePress = async () => {
    try {
      setBusy(true);
      const apple = await signInWithAppleNative();
      await finalizeOAuthSession({
        provider: 'apple',
        idToken: apple.identityToken,
        emailHint: apple.email ?? undefined,
        nameHint: apple.fullName ?? undefined,
      });
    } catch (e) {
      if (
        e &&
        typeof e === 'object' &&
        'code' in e &&
        (e as { code: string }).code === 'ERR_REQUEST_CANCELED'
      ) {
        return;
      }
      Alert.alert('Apple Sign-In failed', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };

  const onGooglePress = async () => {
    if (!request) {
      Alert.alert(
        'Google Sign-In',
        'OAuth is not configured. Add googleIosClientId, googleAndroidClientId, and googleWebClientId to app.json extra.'
      );
      return;
    }
    setBusy(true);
    try {
      await promptAsync();
    } finally {
      setBusy(false);
    }
  };

  const onSkipForNowPress = () => {
    setAuthDeferred(true);
    router.replace('/(tabs)');
  };

  const openLegal = () => {
    router.push('/legal');
  };

  return (
    <AppScreen style={styles.screen}>
      <View style={styles.topHero}>
        <View style={styles.heroOrbWrap}>
          <OrganicOrbButton
            label=""
            onPress={() => {}}
            disabled
            accentColor={theme.colors.primary}
            labelColor={theme.colors.onPrimary}
            rayColor={theme.colors.primary}
            accessibilityLabel="Prayful logo mark"
            containerStyle={styles.logoOrb}
          />
          <View pointerEvents="none" style={styles.logoImageOverlay}>
            <Image
              source={APP_LOGO}
              resizeMode="contain"
              style={[styles.logoImage, { tintColor: theme.colors.onPrimary }]}
            />
          </View>
        </View>
        <AppText baseSize={46} style={[styles.heroGlowText, { color: theme.colors.background }]}>
          PRAYFUL
        </AppText>
      </View>
      <View style={styles.content}>
        <AppText baseSize={11} style={[styles.wordmark, { color: theme.colors.mutedText }]}>
          SIGN IN
        </AppText>
        <AppText baseSize={30} style={[styles.title, { color: theme.colors.text }]}>
          save your prayers & praises
        </AppText>
      </View>
      <View style={styles.footerWrap}>
        <View style={styles.footer}>
          <View style={styles.oauthRow}>
            {Platform.OS === 'ios' ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Sign in with Apple"
                disabled={busy}
                onPress={onApplePress}
                style={({ pressed }) => [
                  styles.oauthCircleBtn,
                  {
                    backgroundColor: theme.colors.text,
                    opacity: pressed || busy ? 0.82 : 1,
                  },
                ]}
              >
                <Ionicons name="logo-apple" size={30} color={theme.colors.background} />
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign in with Google"
              disabled={busy || !request}
              onPress={onGooglePress}
              style={({ pressed }) => [
                styles.oauthCircleBtn,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.mutedText,
                  borderWidth: 1,
                  opacity: pressed || busy ? 0.82 : 1,
                },
              ]}
            >
              <Ionicons name="logo-google" size={30} color={theme.colors.text} />
            </Pressable>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Skip sign in for now"
            disabled={busy}
            onPress={onSkipForNowPress}
            style={({ pressed }) => [styles.skipBtn, { opacity: pressed || busy ? 0.75 : 1 }]}
          >
            <AppText baseSize={15} style={{ color: theme.colors.primary, fontWeight: '600' }}>
              Skip for now
            </AppText>
          </Pressable>
          <View style={styles.complianceWrap}>
            <View style={styles.complianceLinksRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open privacy policy"
                onPress={openLegal}
                style={({ pressed }) => [styles.complianceLinkHit, { opacity: pressed ? 0.65 : 1 }]}
              >
                <AppText
                  baseSize={12}
                  style={[styles.complianceLinkText, { color: theme.colors.mutedText }]}
                >
                  Privacy Policy
                </AppText>
              </Pressable>
              <AppText baseSize={12} style={{ color: theme.colors.mutedText }}>
                •
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open terms of service"
                onPress={openLegal}
                style={({ pressed }) => [styles.complianceLinkHit, { opacity: pressed ? 0.65 : 1 }]}
              >
                <AppText
                  baseSize={12}
                  style={[styles.complianceLinkText, { color: theme.colors.mutedText }]}
                >
                  Terms
                </AppText>
              </Pressable>
            </View>
          </View>
          {busy ? <ActivityIndicator color={theme.colors.primary} style={styles.spinner} /> : null}
        </View>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 28,
    paddingVertical: 20,
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    gap: 10,
    justifyContent: 'flex-end',
    alignItems: 'flex-start',
    paddingBottom: 84,
  },
  topHero: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: -24,
  },
  heroOrbWrap: {
    width: 230,
    height: 230,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoOrb: {
    transform: [{ scale: 0.9 }],
  },
  logoImageOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: {
    width: 52,
    height: 52,
  },
  heroGlowText: {
    marginTop: -12,
    letterSpacing: 1.2,
    fontWeight: '700',
    opacity: 0.5,
    lineHeight: 50,
  },
  wordmark: {
    letterSpacing: 4,
    fontWeight: '600',
  },
  title: {
    fontWeight: '300',
    letterSpacing: -0.5,
    lineHeight: 40,
  },
  hint: {
    marginTop: 2,
    lineHeight: 20,
  },
  footerWrap: {
    width: '100%',
    alignItems: 'center',
  },
  footer: {
    gap: 14,
    marginBottom: 18,
    alignItems: 'center',
  },
  oauthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  oauthCircleBtn: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  complianceWrap: {
    marginTop: 4,
    alignItems: 'center',
  },
  complianceLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  complianceLinkHit: {
    paddingVertical: 2,
  },
  complianceLinkText: {
    textDecorationLine: 'underline',
    fontWeight: '500',
  },
  spinner: {
    marginTop: 8,
  },
});
