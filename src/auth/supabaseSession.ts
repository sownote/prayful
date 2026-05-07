import { getSupabaseClient, isSupabaseConfigured } from '../data/supabase/client';

export type SupabaseSessionBundle = {
  userId: string;
  email: string;
  displayName: string;
  accessToken: string;
  refreshToken: string;
};

export async function signInToSupabaseWithIdToken(input: {
  provider: 'apple' | 'google';
  idToken: string;
  nonce?: string;
}): Promise<SupabaseSessionBundle | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: input.provider,
    token: input.idToken,
    nonce: input.nonce,
  });

  if (error || !data.session || !data.user) {
    return null;
  }

  const meta = data.user.user_metadata as Record<string, string | undefined> | undefined;
  const displayName =
    (typeof meta?.full_name === 'string' && meta.full_name) ||
    (typeof meta?.name === 'string' && meta.name) ||
    data.user.email?.split('@')[0] ||
    'Friend';

  return {
    userId: data.user.id,
    email: data.user.email ?? '',
    displayName,
    accessToken: data.session.access_token,
    refreshToken: data.session.refresh_token,
  };
}

export async function signOutSupabaseAuth(): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return;
  }
  await supabase.auth.signOut();
}
