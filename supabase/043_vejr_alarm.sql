-- supabase/043_vejr_alarm.sql
-- NY FIL. Fiskevejr-alarm: brugeren vælger en vejrplads og en art og får en push-besked om morgenen,
-- når fiskescoren er høj den dag. Højst 5 alarmer pr. bruger. Sendes af /api/cron/fiskevejr.
-- Kør hele filen én gang i Supabase → SQL Editor.

create table if not exists public.weather_alerts (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  spot       text not null check (spot ~ '^[a-z0-9-]{2,40}$'),
  species    text not null check (species in ('havoerred', 'hornfisk', 'torsk')),
  created_at timestamptz not null default now(),
  primary key (user_id, spot, species)
);
create index if not exists weather_alerts_spot_idx on public.weather_alerts (spot);

alter table public.weather_alerts enable row level security;

drop policy if exists "vejralarm: læs egne" on public.weather_alerts;
create policy "vejralarm: læs egne" on public.weather_alerts for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "vejralarm: opret egne" on public.weather_alerts;
create policy "vejralarm: opret egne" on public.weather_alerts for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select count(*) from public.weather_alerts a where a.user_id = (select auth.uid())) < 5
  );

drop policy if exists "vejralarm: slet egne" on public.weather_alerts;
create policy "vejralarm: slet egne" on public.weather_alerts for delete to authenticated using (user_id = (select auth.uid()));

notify pgrst, 'reload schema';
