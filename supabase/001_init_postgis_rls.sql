create extension if not exists postgis;
create extension if not exists pgcrypto;

create table if not exists public.ser_segments (
  id uuid primary key default gen_random_uuid(),
  zone_code text not null,
  segment_name text,
  side text check (side in ('L','R','BOTH')),
  length_m int,
  approx_slots int,
  geom geography(LineString, 4326)
);
create index if not exists ser_segments_gix on public.ser_segments using gist(geom);

create table if not exists public.occupancy_signals (
  id bigserial primary key,
  segment_id uuid references public.ser_segments(id) on delete cascade,
  ts timestamptz not null default now(),
  source text check (source in ('crowd_open','crowd_taken','meter_txn','probe','parking_app')),
  weight real default 1.0,
  value real not null,
  user_id uuid
);
create index if not exists occ_seg_ts on public.occupancy_signals(segment_id, ts);

create table if not exists public.search_sessions (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  user_id uuid,
  start_point geography(Point, 4326),
  parked_point geography(Point, 4326),
  time_to_park_sec int,
  success boolean,
  segment_id uuid references public.ser_segments(id)
);

alter table public.occupancy_signals enable row level security;
alter table public.search_sessions enable row level security;

create policy "read_segments_public" on public.ser_segments for select using (true);
create policy "insert_signals_auth" on public.occupancy_signals for insert to authenticated with check (auth.uid() = user_id);
create policy "read_signals_aggregated" on public.occupancy_signals for select to authenticated using (true);
create policy "insert_sessions_auth" on public.search_sessions for insert to authenticated with check (auth.uid() = user_id);
create policy "select_own_sessions" on public.search_sessions for select to authenticated using (auth.uid() = user_id);
