# Paywall Entitlement Matrix

This file maps premium capabilities to entitlement keys and gate points.
Update this file with your final premium catalog before launch.

## Free Core

- Onboarding
- Account creation/sign in
- Create/edit personal prayer requests
- Basic group usage
- View and pray for public requests
- Basic local reminders

## Premium Entitlements

| Entitlement Key | Feature | Gate Points | Locked Fallback |
| --- | --- | --- | --- |
| `premium.groups.advancedPermissions` | Advanced group permissions | `group-management`, `invite-permissions` | Show paywall sheet with premium benefits |
| `premium.realtime.multiDevice` | Realtime multi-device sync | `realtime-toggle`, `multi-device-sync` | Toggle disabled + paywall CTA |
| `premium.reminders.advancedScheduling` | Advanced reminder automation | `reminder-automation` | Keep basic reminders, prompt upgrade |
| `premium.focus.pauseDistractingApps` | Focus mode integrations | `pause-distracting-apps` | Show guided setup teaser + upgrade CTA |
| `premium.ai.prayerBuilderPlus` | AI prayer builder plus | `ai-prayer-builder` | Fallback to free generation |
| `premium.theme.premiumPacks` | Premium themes | `theme-picker-premium` | Lock premium swatches |
| `premium.public.higherPostingLimits` | Higher public posting limits | `public-posting-limit` | Keep free rate limit |
| `premium.custom.placeholder1` | Custom premium feature 1 | `custom-gate-1` | Define fallback |
| `premium.custom.placeholder2` | Custom premium feature 2 | `custom-gate-2` | Define fallback |

## TODO Before Release

1. Replace placeholder entitlements with your final premium list.
2. Add route-level and API-level gate checks for each key.
3. Add App Store and Play Store subscription disclosure text.
4. Verify restore purchases and downgrade behavior.
