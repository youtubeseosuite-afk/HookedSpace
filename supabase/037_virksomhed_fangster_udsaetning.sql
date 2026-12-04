-- supabase/037_virksomhed_fangster_udsaetning.sql
-- NY FIL. Fangster hos virksomheder og udsætninger med push.
--   * posts.catch_business_id: en fangst kan knyttes til en godkendt virksomhed ("Fanget hos Hjortsø Put & Take").
--     Bruges til fangstvæg og topliste på virksomhedens side og til QR-skiltet ved søen.
--   * posts.stocking_kg + posts.stocking_species_id: en virksomhed (put & take) kan melde en udsætning
--     ("Vi har sat 150 kg regnbueørred ud"). Kun i opslag, der laves som virksomheden.
--   * Ny notifikationstype 'business_stocking': alle følgere får besked (og push) om udsætningen.
--     Højst én udsætnings-notifikation pr. virksomhed pr. 6 timer, så følgerne ikke bliver spammet.
-- Kør hele filen én gang i Supabase → SQL Editor.

-- =========================================================
-- FANGET HOS
-- =========================================================
alter table public.posts add column if not exists catch_business_id uuid references public.businesses(id) on delete set null;
create index if not exists posts_catch_business_idx on public.posts (catch_business_id, created_at desc) where catch_business_id is not null;

-- Kun godkendte virksomheder kan vælges, og kun på fangster (opslag med art)
create or replace function public.check_catch_business()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.catch_business_id is not null then
    if new.species_id is null
       or not exists (select 1 from public.businesses b where b.id = new.catch_business_id and b.status = 'approved') then
      new.catch_business_id := null;
    end if;
  end if;
  return new;
end; $$;

drop trigger if exists posts_check_catch_business on public.posts;
create trigger posts_check_catch_business
  before insert or update of catch_business_id, species_id on public.posts
  for each row execute function public.check_catch_business();

-- =========================================================
-- UDSÆTNINGER
-- =========================================================
alter table public.posts add column if not exists stocking_kg numeric(7,1);
alter table public.posts add column if not exists stocking_species_id smallint references public.species(id) on delete set null;

alter table public.posts drop constraint if exists posts_stocking_check;
alter table public.posts
  add constraint posts_stocking_check
  check (
    stocking_kg is null
    or (stocking_kg > 0 and stocking_kg <= 100000 and business_id is not null)
  );

create index if not exists posts_stocking_idx on public.posts (business_id, created_at desc) where stocking_kg is not null;

-- Ny notifikationstype
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications
  add constraint notifications_type_check
  check (type in (
    'reaction','comment','tag','follow','share','badge','challenge','group_request','group_approved','flex_level',
    'auction_outbid','auction_won','auction_sold','auction_unsold','auction_message','auction_rating','auction_lost',
    'article_comment','referral','business_approved','business_rejected','business_admin','business_stocking'
  ));

-- Giv følgerne besked, når en udsætning bliver slået op
create or replace function public.notify_business_stocking()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.stocking_kg is null or new.business_id is null or new.visibility <> 'public' then
    return new;
  end if;
  -- Højst én runde besked pr. virksomhed pr. 6 timer
  if exists (
    select 1 from public.posts p
    where p.business_id = new.business_id and p.stocking_kg is not null and p.id <> new.id
      and p.created_at > now() - interval '6 hours'
  ) then
    return new;
  end if;

  insert into public.notifications (user_id, actor_id, type, business_id, post_id)
  select f.user_id, new.user_id, 'business_stocking', new.business_id, new.id
  from public.business_follows f
  where f.business_id = new.business_id and f.user_id <> new.user_id;

  return new;
exception when others then
  -- Beskederne må aldrig forhindre, at opslaget bliver gemt
  return new;
end; $$;

drop trigger if exists posts_notify_stocking on public.posts;
create trigger posts_notify_stocking
  after insert on public.posts
  for each row execute function public.notify_business_stocking();
