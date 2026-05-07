export type EntitlementKey =
  | 'premium.groups.advancedPermissions'
  | 'premium.realtime.multiDevice'
  | 'premium.reminders.advancedScheduling'
  | 'premium.focus.pauseDistractingApps'
  | 'premium.ai.prayerBuilderPlus'
  | 'premium.theme.premiumPacks'
  | 'premium.public.higherPostingLimits'
  | 'premium.custom.placeholder1'
  | 'premium.custom.placeholder2';

export type EntitlementDefinition = {
  key: EntitlementKey;
  title: string;
  description: string;
  /** Which app touch points must check this entitlement. */
  gatePoints: readonly string[];
  fallbackMessage: string;
};

/**
 * Premium catalog scaffolding.
 * Replace placeholder entries with the exact premium list you want.
 */
export const ENTITLEMENT_CATALOG: readonly EntitlementDefinition[] = [
  {
    key: 'premium.groups.advancedPermissions',
    title: 'Advanced Group Permissions',
    description: 'Fine-grained member roles and invite administration.',
    gatePoints: ['group-management', 'invite-permissions'],
    fallbackMessage: 'Upgrade to manage advanced group permissions.',
  },
  {
    key: 'premium.realtime.multiDevice',
    title: 'Realtime Multi-Device Sync',
    description: 'Immediate prayer request updates across devices and members.',
    gatePoints: ['realtime-toggle', 'multi-device-sync'],
    fallbackMessage: 'Upgrade to turn on realtime multi-device updates.',
  },
  {
    key: 'premium.reminders.advancedScheduling',
    title: 'Advanced Reminder Scheduling',
    description: 'Custom reminder windows, quiet hours, and smarter automation.',
    gatePoints: ['reminder-automation'],
    fallbackMessage: 'Upgrade for advanced reminder scheduling.',
  },
  {
    key: 'premium.focus.pauseDistractingApps',
    title: 'Focus Mode Integrations',
    description: 'Pause distracting apps during prayer sessions where supported.',
    gatePoints: ['pause-distracting-apps'],
    fallbackMessage: 'Upgrade to unlock guided focus integrations.',
  },
  {
    key: 'premium.ai.prayerBuilderPlus',
    title: 'AI Prayer Builder Plus',
    description: 'Premium AI-assisted prayer generation and enhancements.',
    gatePoints: ['ai-prayer-builder'],
    fallbackMessage: 'Upgrade to unlock AI Prayer Builder Plus.',
  },
  {
    key: 'premium.theme.premiumPacks',
    title: 'Premium Theme Packs',
    description: 'Expanded theme sets and advanced appearance controls.',
    gatePoints: ['theme-picker-premium'],
    fallbackMessage: 'Upgrade to unlock premium themes.',
  },
  {
    key: 'premium.public.higherPostingLimits',
    title: 'Higher Public Posting Limits',
    description: 'Raise public request limits for verified ministry usage.',
    gatePoints: ['public-posting-limit'],
    fallbackMessage: 'Upgrade to raise public posting limits.',
  },
  {
    key: 'premium.custom.placeholder1',
    title: 'Custom Premium Feature 1',
    description: 'Replace with your exact paywall feature.',
    gatePoints: ['custom-gate-1'],
    fallbackMessage: 'Upgrade to unlock this premium feature.',
  },
  {
    key: 'premium.custom.placeholder2',
    title: 'Custom Premium Feature 2',
    description: 'Replace with your exact paywall feature.',
    gatePoints: ['custom-gate-2'],
    fallbackMessage: 'Upgrade to unlock this premium feature.',
  },
] as const;

export function getEntitlementDefinition(key: EntitlementKey): EntitlementDefinition | undefined {
  return ENTITLEMENT_CATALOG.find((entry) => entry.key === key);
}
