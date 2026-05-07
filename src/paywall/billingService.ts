import { Platform } from 'react-native';
import Purchases, { LOG_LEVEL, type CustomerInfo } from 'react-native-purchases';

import { env } from '../config/env';

let configured = false;

function platformApiKey() {
  return Platform.OS === 'ios' ? env.revenueCatApiKeyIos : env.revenueCatApiKeyAndroid;
}

export async function initializeBilling(userId: string) {
  if (configured) {
    await Purchases.logIn(userId);
    return;
  }
  const apiKey = platformApiKey();
  if (!apiKey) {
    return;
  }
  Purchases.setLogLevel(LOG_LEVEL.INFO);
  await Purchases.configure({ apiKey, appUserID: userId });
  configured = true;
}

export async function restorePurchases(): Promise<CustomerInfo | null> {
  if (!configured) {
    return null;
  }
  return Purchases.restorePurchases();
}

export async function getCustomerInfo(): Promise<CustomerInfo | null> {
  if (!configured) {
    return null;
  }
  return Purchases.getCustomerInfo();
}
