import { useMemo } from 'react';

import { useAppStore } from '../hooks/useAppStore';
import type { EntitlementKey } from './catalog';

export function useEntitlements() {
  const profile = useAppStore((state) => state.userProfile);

  return useMemo(() => {
    const hasPremium = Boolean(profile.isPremium);

    return {
      hasPremium,
      hasEntitlement: (_key: EntitlementKey) => hasPremium,
    };
  }, [profile.isPremium]);
}
