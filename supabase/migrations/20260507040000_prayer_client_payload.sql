-- Store full client-shaped prayer request for simpler mobile sync (normalized columns remain).
alter table public.prayer_requests
  add column if not exists client_payload jsonb;
