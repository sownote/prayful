# Supabase Setup Notes

1. Create a Supabase project.
2. Run migrations in `supabase/migrations`.
3. Enable email auth providers you need.
4. Configure environment variables in Expo:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
5. Configure service role secret only in trusted server/edge function environments.

## Realtime Channels

- `prayer_requests`
- `prayer_request_updates`
- `group_invites`
- `group_memberships`

Use row-level security policies to constrain subscription visibility.
