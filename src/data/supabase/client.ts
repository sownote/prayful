import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { env } from '../../config/env';

let singleton: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(env.supabaseUrl?.trim() && env.supabaseAnonKey?.trim());
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!singleton) {
    singleton = createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }
  return singleton;
}
