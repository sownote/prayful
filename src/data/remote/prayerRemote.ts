import { createClient } from '@supabase/supabase-js';

import { env } from '../../config/env';
import {
  PERSONAL_PRAYER_GROUP_KEY,
  normalizePrayerGroups,
} from '../../logic/prayerRequestGroups';
import { isSupabaseConfigured } from '../supabase/client';
import type { PrayerListItem } from '../../types';

function getAuthedClient(accessToken: string) {
  if (!isSupabaseConfigured()) {
    return null;
  }
  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  });
}

function mapRowToPrayerItem(row: Record<string, unknown>): PrayerListItem | null {
  const payload = row.client_payload;
  if (payload && typeof payload === 'object') {
    return payload as PrayerListItem;
  }

  const id = typeof row.id === 'string' ? row.id : null;
  const ownerId = typeof row.owner_id === 'string' ? row.owner_id : '';
  if (!id) {
    return null;
  }

  return {
    id,
    targetName: typeof row.target_name === 'string' ? row.target_name : '',
    requestDetails: typeof row.request_details === 'string' ? row.request_details : '',
    groups: [PERSONAL_PRAYER_GROUP_KEY],
    isPublic: Boolean(row.is_public),
    isAnswered: Boolean(row.is_answered),
    isDeleted: Boolean(row.is_deleted),
    createdAt: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
    createdByUserId: ownerId,
    praiseReportText: typeof row.praise_report_text === 'string' ? row.praise_report_text : undefined,
    prayerReminderEnabled: Boolean(row.prayer_reminder_enabled),
    prayerReminderAt: typeof row.prayer_reminder_at === 'string' ? row.prayer_reminder_at : null,
    prayerReminderNotificationId: null,
    prayerRealtimeUpdatesEnabled: Boolean(row.prayer_realtime_updates_enabled),
  };
}

export async function fetchRemotePrayerList(accessToken: string): Promise<PrayerListItem[]> {
  const supabase = getAuthedClient(accessToken);
  if (!supabase) {
    return [];
  }

  const { data: userRes, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userRes.user?.id) {
    return [];
  }
  const uid = userRes.user.id;

  const { data, error } = await supabase
    .from('prayer_requests')
    .select('*')
    .eq('owner_id', uid)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false });

  if (error || !data) {
    return [];
  }

  const out: PrayerListItem[] = [];
  for (const row of data as Record<string, unknown>[]) {
    const item = mapRowToPrayerItem(row);
    if (item) {
      const g = normalizePrayerGroups(item.groups ?? []);
      out.push({
        ...item,
        groups: g.length > 0 ? g : [PERSONAL_PRAYER_GROUP_KEY],
      });
    }
  }
  return out;
}

export async function upsertRemotePrayerRequest(
  accessToken: string,
  item: PrayerListItem
): Promise<void> {
  const supabase = getAuthedClient(accessToken);
  if (!supabase) {
    return;
  }
  const { data: userRes, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userRes.user?.id) {
    return;
  }
  const uid = userRes.user.id;

  const row = {
    id: item.id,
    owner_id: uid,
    target_name: item.targetName,
    request_details: item.requestDetails,
    is_public: item.isPublic,
    is_answered: item.isAnswered,
    is_deleted: item.isDeleted,
    prayer_realtime_updates_enabled: item.prayerRealtimeUpdatesEnabled ?? false,
    prayer_reminder_enabled: item.prayerReminderEnabled ?? false,
    prayer_reminder_at: item.prayerReminderAt,
    praise_report_text: item.praiseReportText ?? null,
    client_payload: item as unknown as Record<string, unknown>,
    created_at: item.createdAt,
  };

  const { error } = await supabase.from('prayer_requests').upsert(row, { onConflict: 'id' });
  if (error) {
    console.warn('[prayerRemote] upsert failed', error.message);
  }
}

export async function markRemotePrayerRequestDeleted(accessToken: string, id: string): Promise<void> {
  const supabase = getAuthedClient(accessToken);
  if (!supabase) {
    return;
  }
  const { error } = await supabase.from('prayer_requests').update({ is_deleted: true }).eq('id', id);
  if (error) {
    console.warn('[prayerRemote] delete failed', error.message);
  }
}
