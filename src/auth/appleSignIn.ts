import * as AppleAuthentication from 'expo-apple-authentication';
import { Platform } from 'react-native';

export type AppleSignInResult = {
  identityToken: string;
  nonce?: string;
  appleUserId: string;
  email: string | null;
  fullName: string | null;
};

export async function signInWithAppleNative(): Promise<AppleSignInResult> {
  if (Platform.OS !== 'ios') {
    throw new Error('Sign in with Apple is only available on iOS.');
  }

  const available = await AppleAuthentication.isAvailableAsync();
  if (!available) {
    throw new Error('Sign in with Apple is not available on this device.');
  }

  const credential = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
  });

  if (!credential.identityToken) {
    throw new Error('Missing Apple identity token.');
  }

  const given = credential.fullName?.givenName ?? '';
  const family = credential.fullName?.familyName ?? '';
  const combined = [given, family].filter(Boolean).join(' ').trim();

  return {
    identityToken: credential.identityToken,
    nonce: credential.authorizationCode ?? undefined,
    appleUserId: credential.user,
    email: credential.email ?? null,
    fullName: combined.length > 0 ? combined : null,
  };
}
