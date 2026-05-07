import * as LocalAuthentication from 'expo-local-authentication';

/**
 * After OAuth, optionally confirm with Face ID / Touch ID when available.
 * If biometrics are unavailable, succeeds without prompting.
 */
export async function confirmIdentityWithBiometrics(): Promise<boolean> {
  try {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    if (!compatible) {
      return true;
    }
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (!enrolled) {
      return true;
    }
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Confirm it’s you',
      cancelLabel: 'Cancel',
      disableDeviceFallback: false,
    });
    return result.success;
  } catch {
    return true;
  }
}
