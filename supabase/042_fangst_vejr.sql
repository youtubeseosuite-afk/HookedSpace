-- supabase/042_fangst_vejr.sql
-- NY FIL. Fiskevejr trin 2: vejret gemmes på en fangst.
--   posts.weather_spot  = den valgte vejrplads (slug fra /vejr, fx "lillebaelt"). Ingen koordinater.
--   posts.catch_weather = DMI-vejret på pladsen, da fangsten blev delt (luft, vind, tryk, vandstand, strøm, vand, måne …).
-- Begge felter skrives kun af serveren (service role). Brugere kan ikke selv sætte eller rette dem,
-- så tallene kan bruges til statistik senere.
-- Kør hele filen én gang i Supabase → SQL Editor.

alter table public.posts add column if not exists weather_spot text;
alter table public.posts add column if not exists catch_weather jsonb;

alter table public.posts drop constraint if exists posts_weather_spot_check;
alter table public.posts
  add constraint posts_weather_spot_check
  check (weather_spot is null or weather_spot ~ '^[a-z0-9-]{2,40}$');

-- Kun serveren må skrive felterne. Fra appen (anon/authenticated) bliver de ignoreret.
create or replace function public.guard_catch_weather()
returns trigger language plpgsql set search_path = public as $$
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.weather_spot := null;
      new.catch_weather := null;
    else
      new.weather_spot := old.weather_spot;
      new.catch_weather := old.catch_weather;
    end if;
  end if;
  return new;
end; $$;

drop trigger if exists posts_guard_catch_weather on public.posts;
create trigger posts_guard_catch_weather
  before insert or update on public.posts
  for each row execute function public.guard_catch_weather();

revoke execute on function public.guard_catch_weather() from public, anon, authenticated;

create index if not exists posts_weather_spot_idx on public.posts (weather_spot, created_at desc) where weather_spot is not null;

notify pgrst, 'reload schema';
