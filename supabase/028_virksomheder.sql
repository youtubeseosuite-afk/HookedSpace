-- supabase/028_virksomheder.sql
-- NY FIL. Virksomhedssider på FiskoMan (put & take-søer, grejbutikker, foreninger, fiskeguider).
--   * businesses: selve siden (navn, type, kontaktinfo, logo, status).
--     Alle brugere kan ansøge. Siden er skjult ("pending"), indtil admin godkender den.
--   * business_members: hvem der administrerer siden (ejer/administrator).
--   * business_follows: brugere der følger siden (+ automatisk tæller).
--   * business_stats_daily: visninger og klik pr. dag (kun synligt for sidens administratorer og admin).
--   * posts.business_id: et opslag kan laves "som virksomheden" af en administrator.
--   * Lager til logo og coverbillede (bucket business-images, mappe = virksomhedens id).
--   * Notifikationer: business_approved / business_rejected.
-- Kør hele filen én gang i Supabase → SQL Editor.

-- =========================================================
-- VIRKSOMHEDER
-- =========================================================
create table if not exists public.businesses (
  id               uuid primary key default gen_random_uuid(),
  slug             text unique,
  name             text not null check (char_length(trim(name)) between 2 and 80),
  type             text not null check (type in ('put_take','grejbutik','forening','guide')),
  description      text check (char_length(description) <= 3000),
  logo_path        text,
  cover_path       text,
  address          text check (char_length(address) <= 120),
  postal_code      text check (char_length(postal_code) <= 10),
  city             text check (char_length(city) <= 60),
  region           text,
  phone            text check (char_length(phone) <= 30),
  email            text check (char_length(email) <= 120),
  website          text check (char_length(website) <= 200),
  opening_hours    text check (char_length(opening_hours) <= 500),
  status           text not null default 'pending' check (status in ('pending','approved','rejected','suspended')),
  rejection_reason text,
  followers_count  int not null default 0,
  created_by       uuid references public.profiles(id) on delete set null,
  created_at       timestamptz not null default now(),
  approved_at      timestamptz,
  approved_by      uuid references public.profiles(id) on delete set null
);
create index if not exists businesses_status_idx on public.businesses (status, created_at desc);
create index if not exists businesses_type_region_idx on public.businesses (type, region) where status = 'approved';

create table if not exists public.business_members (
  business_id  uuid not null references public.businesses(id) on delete cascade,
  user_id      uuid not null references public.profiles(id) on delete cascade,
  role         text not null default 'admin' check (role in ('owner','admin')),
  created_at   timestamptz not null default now(),
  primary key (business_id, user_id)
);
create index if not exists business_members_user_idx on public.business_members (user_id);

-- Er brugeren administrator af virksomheden?
create or replace function public.is_business_member(bid uuid, uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.business_members where business_id = bid and user_id = uid);
$$;
grant execute on function public.is_business_member(uuid, uuid) to anon, authenticated;

-- Samme tjek ud fra en mappe i lageret (tåler mapper, der ikke er et id)
create or replace function public.is_business_member_folder(p_folder text, uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when p_folder ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then exists (select 1 from public.business_members where business_id = p_folder::uuid and user_id = uid)
    else false
  end;
$$;
grant execute on function public.is_business_member_folder(text, uuid) to authenticated;

-- Pænt link ud fra navnet: "Søndergårds Put & Take" → "soendergaards-put-take"
create or replace function public.business_slugify(p text)
returns text language sql immutable as $$
  select trim(both '-' from regexp_replace(
    replace(replace(replace(replace(replace(replace(lower(coalesce(p, '')), 'æ','ae'), 'ø','oe'), 'å','aa'), 'é','e'), 'ü','u'), 'ö','oe'),
    '[^a-z0-9]+', '-', 'g'));
$$;

-- Ved oprettelse: status, godkendelse og tæller kan ikke sættes af brugeren; slug laves automatisk
create or replace function public.businesses_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  base text;
  candidate text;
  n int := 1;
begin
  new.created_by := auth.uid();
  new.status := 'pending';
  new.rejection_reason := null;
  new.followers_count := 0;
  new.approved_at := null;
  new.approved_by := null;
  new.created_at := now();

  base := left(public.business_slugify(new.name), 60);
  if base = '' then base := 'virksomhed'; end if;
  candidate := base;
  while exists (select 1 from public.businesses where slug = candidate) loop
    n := n + 1;
    candidate := base || '-' || n;
  end loop;
  new.slug := candidate;
  return new;
end; $$;

drop trigger if exists businesses_before_insert on public.businesses;
create trigger businesses_before_insert
  before insert on public.businesses
  for each row execute function public.businesses_before_insert();

-- Den, der opretter siden, bliver automatisk ejer
create or replace function public.businesses_after_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.created_by is not null then
    insert into public.business_members (business_id, user_id, role)
    values (new.id, new.created_by, 'owner')
    on conflict do nothing;
  end if;
  return new;
end; $$;

drop trigger if exists businesses_after_insert on public.businesses;
create trigger businesses_after_insert
  after insert on public.businesses
  for each row execute function public.businesses_after_insert();

-- Ved redigering: kun admin (service role) kan ændre status, godkendelse, slug, ejer og tæller
create or replace function public.businesses_before_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_site_admin(auth.uid()) then
    new.status := old.status;
    new.rejection_reason := old.rejection_reason;
    new.approved_at := old.approved_at;
    new.approved_by := old.approved_by;
    new.slug := old.slug;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.followers_count := old.followers_count;
    -- Afvist side der rettes: send den til godkendelse igen
    if old.status = 'rejected' then
      new.status := 'pending';
      new.rejection_reason := null;
    end if;
  end if;
  return new;
end; $$;

drop trigger if exists businesses_before_update on public.businesses;
create trigger businesses_before_update
  before update on public.businesses
  for each row execute function public.businesses_before_update();

alter table public.businesses enable row level security;

drop policy if exists "businesses: læs" on public.businesses;
create policy "businesses: læs"
  on public.businesses for select
  using (
    status = 'approved'
    or public.is_business_member(id, auth.uid())
    or public.is_site_admin(auth.uid())
  );

drop policy if exists "businesses: ansøg" on public.businesses;
create policy "businesses: ansøg"
  on public.businesses for insert to authenticated
  with check (not public.is_banned(auth.uid()));

drop policy if exists "businesses: rediger egne" on public.businesses;
create policy "businesses: rediger egne"
  on public.businesses for update to authenticated
  using (public.is_business_member(id, auth.uid()))
  with check (public.is_business_member(id, auth.uid()));
-- Sletning sker via admin.

alter table public.business_members enable row level security;

drop policy if exists "business_members: læs" on public.business_members;
create policy "business_members: læs"
  on public.business_members for select to authenticated
  using (public.is_business_member(business_id, auth.uid()) or public.is_site_admin(auth.uid()));
-- Tilføj/fjern administratorer sker via admin indtil videre.

-- =========================================================
-- FØLGERE
-- =========================================================
create table if not exists public.business_follows (
  business_id  uuid not null references public.businesses(id) on delete cascade,
  user_id      uuid not null references public.profiles(id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (business_id, user_id)
);
create index if not exists business_follows_user_idx on public.business_follows (user_id);

alter table public.business_follows enable row level security;

drop policy if exists "business_follows: læs" on public.business_follows;
create policy "business_follows: læs"
  on public.business_follows for select
  using (true);

drop policy if exists "business_follows: følg" on public.business_follows;
create policy "business_follows: følg"
  on public.business_follows for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.businesses b where b.id = business_id and b.status = 'approved')
  );

drop policy if exists "business_follows: stop" on public.business_follows;
create policy "business_follows: stop"
  on public.business_follows for delete to authenticated
  using (user_id = auth.uid());

create or replace function public.business_follows_count()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.businesses set followers_count = followers_count + 1 where id = new.business_id;
  elsif tg_op = 'DELETE' then
    update public.businesses set followers_count = greatest(0, followers_count - 1) where id = old.business_id;
  end if;
  return null;
end; $$;

drop trigger if exists business_follows_count on public.business_follows;
create trigger business_follows_count
  after insert or delete on public.business_follows
  for each row execute function public.business_follows_count();

-- =========================================================
-- STATISTIK PR. DAG
-- =========================================================
create table if not exists public.business_stats_daily (
  business_id     uuid not null references public.businesses(id) on delete cascade,
  day             date not null,
  page_views      int not null default 0,
  website_clicks  int not null default 0,
  phone_clicks    int not null default 0,
  email_clicks    int not null default 0,
  map_clicks      int not null default 0,
  post_views      int not null default 0,
  primary key (business_id, day)
);

alter table public.business_stats_daily enable row level security;

drop policy if exists "business_stats: læs egne" on public.business_stats_daily;
create policy "business_stats: læs egne"
  on public.business_stats_daily for select to authenticated
  using (public.is_business_member(business_id, auth.uid()) or public.is_site_admin(auth.uid()));
-- Skrivning sker kun via track_business_event().

-- Tæl en visning eller et klik (kaldes fra siden; administratorernes egne besøg tælles ikke)
create or replace function public.track_business_event(p_business uuid, p_kind text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  d date := (now() at time zone 'Europe/Copenhagen')::date;
begin
  if p_kind not in ('view','website','phone','email','map','post_view') then return; end if;
  if auth.uid() is not null and public.is_business_member(p_business, auth.uid()) then return; end if;
  if not exists (select 1 from public.businesses where id = p_business and status = 'approved') then return; end if;

  insert into public.business_stats_daily (business_id, day) values (p_business, d)
  on conflict (business_id, day) do nothing;

  update public.business_stats_daily set
    page_views     = page_views     + (p_kind = 'view')::int,
    website_clicks = website_clicks + (p_kind = 'website')::int,
    phone_clicks   = phone_clicks   + (p_kind = 'phone')::int,
    email_clicks   = email_clicks   + (p_kind = 'email')::int,
    map_clicks     = map_clicks     + (p_kind = 'map')::int,
    post_views     = post_views     + (p_kind = 'post_view')::int
  where business_id = p_business and day = d;
exception when others then
  return; -- Statistik må aldrig give fejl på siden
end; $$;
revoke execute on function public.track_business_event(uuid, text) from public;
grant execute on function public.track_business_event(uuid, text) to anon, authenticated;

-- =========================================================
-- OPSLAG SOM VIRKSOMHED
-- =========================================================
alter table public.posts add column if not exists business_id uuid references public.businesses(id) on delete set null;
create index if not exists posts_business_idx on public.posts (business_id, created_at desc) where business_id is not null;

-- Kun administratorer af en godkendt virksomhed kan poste som virksomheden
create or replace function public.posts_check_business()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.business_id is not null
     and (tg_op = 'INSERT' or new.business_id is distinct from old.business_id) then
    if not public.is_business_member(new.business_id, new.user_id) then
      raise exception 'Du kan ikke poste som denne virksomhed.';
    end if;
    if not exists (select 1 from public.businesses where id = new.business_id and status = 'approved') then
      raise exception 'Virksomhedssiden er ikke godkendt endnu.';
    end if;
  end if;
  return new;
end; $$;

drop trigger if exists posts_check_business on public.posts;
create trigger posts_check_business
  before insert or update on public.posts
  for each row execute function public.posts_check_business();

-- =========================================================
-- BILLEDER (logo og cover) – mappe = virksomhedens id
-- =========================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('business-images', 'business-images', true, 5242880, array['image/webp','image/jpeg','image/png'])
on conflict (id) do nothing;

drop policy if exists "business-images: upload" on storage.objects;
create policy "business-images: upload"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'business-images'
    and public.is_business_member_folder((storage.foldername(name))[1], auth.uid())
  );

drop policy if exists "business-images: slet" on storage.objects;
create policy "business-images: slet"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'business-images'
    and public.is_business_member_folder((storage.foldername(name))[1], auth.uid())
  );

drop policy if exists "business-images: se" on storage.objects;
create policy "business-images: se"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'business-images'
    and public.is_business_member_folder((storage.foldername(name))[1], auth.uid())
  );

-- =========================================================
-- NOTIFIKATIONER: godkendt / afvist
-- =========================================================
alter table public.notifications add column if not exists business_id uuid references public.businesses(id) on delete cascade;
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications
  add constraint notifications_type_check
  check (type in (
    'reaction','comment','tag','follow','share','badge','challenge','group_request','group_approved','flex_level',
    'auction_outbid','auction_won','auction_sold','auction_unsold','auction_message','auction_rating',
    'article_comment','referral','business_approved','business_rejected'
  ));
