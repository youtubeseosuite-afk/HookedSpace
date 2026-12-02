-- supabase/026_invitationer.sql
-- NY FIL. Invitationer: hver bruger har et personligt link (fiskoman.dk/i/brugernavn).
--   * Opretter en ny bruger sig via linket, bliver den, der inviterede, gemt (tabellen referrals).
--   * Når den nye bruger laver sit første opslag, får den, der inviterede, 10 Flex og en notifikation.
--   * Værn mod snyd: man kan ikke invitere sig selv, kun nye konti (højst 7 dage gamle) kan registreres,
--     og man kan højst få bonus for 10 invitationer pr. 30 dage.
-- Bonussen gives som system-Flex (uden afsender), fordi nye konti ellers først kan give Flex efter 3 dage.
-- Kør hele filen én gang i Supabase → SQL Editor.

-- =========================================================
-- INVITATIONER
-- =========================================================
create table if not exists public.referrals (
  user_id      uuid primary key references public.profiles(id) on delete cascade,  -- den nye bruger
  inviter_id   uuid not null references public.profiles(id) on delete cascade,     -- den, der inviterede
  created_at   timestamptz not null default now(),
  rewarded_at  timestamptz,                                                         -- hvornår bonussen blev givet
  check (user_id <> inviter_id)
);
create index if not exists referrals_inviter_idx on public.referrals (inviter_id, created_at desc);

alter table public.referrals enable row level security;

-- Man kan kun se dem, man selv har inviteret
drop policy if exists "referrals: læs egne" on public.referrals;
create policy "referrals: læs egne"
  on public.referrals for select to authenticated
  using (inviter_id = auth.uid());
-- Oprettelse sker kun gennem claim_referral().

-- Kaldes, når en ny bruger er færdig med at oprette sin profil og kom via et invitationslink
create or replace function public.claim_referral(p_username text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  inviter uuid;
begin
  if uid is null or p_username is null then return; end if;

  select id into inviter from public.profiles where username = lower(trim(p_username));
  if inviter is null or inviter = uid then return; end if;

  -- Kun nye konti
  if (select created_at from public.profiles where id = uid) < now() - interval '7 days' then return; end if;

  -- Ikke hvis de har blokeret hinanden
  if exists (
    select 1 from public.blocks
    where (blocker_id = uid and blocked_id = inviter) or (blocker_id = inviter and blocked_id = uid)
  ) then return; end if;

  insert into public.referrals (user_id, inviter_id) values (uid, inviter)
  on conflict (user_id) do nothing;
end; $$;
revoke execute on function public.claim_referral(text) from public, anon;
grant execute on function public.claim_referral(text) to authenticated;

-- =========================================================
-- FLEX OG NOTIFIKATION: nye typer 'referral'
-- =========================================================
alter table public.flex_events drop constraint if exists flex_events_kind_check;
alter table public.flex_events
  add constraint flex_events_kind_check
  check (kind in ('reaction','comment','share','follow','badge','challenge','rating','referral'));

alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications
  add constraint notifications_type_check
  check (type in (
    'reaction','comment','tag','follow','share','badge','challenge','group_request','group_approved','flex_level',
    'auction_outbid','auction_won','auction_sold','auction_unsold','auction_message','auction_rating',
    'article_comment','referral'
  ));

-- =========================================================
-- BONUS: den nyes første opslag → 10 Flex til den, der inviterede
-- =========================================================
create or replace function public.referral_reward()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  r record;
begin
  select * into r from public.referrals where user_id = new.user_id and rewarded_at is null;
  if not found then return new; end if;

  -- Bortviste får ingen bonus
  if public.is_banned(new.user_id) or public.is_banned(r.inviter_id) then return new; end if;

  -- Højst 10 bonusser pr. 30 dage
  if (select count(*) from public.referrals
      where inviter_id = r.inviter_id and rewarded_at > now() - interval '30 days') >= 10 then
    return new;
  end if;

  update public.referrals set rewarded_at = now() where user_id = new.user_id;
  perform public.give_flex(r.inviter_id, null, 'referral', new.user_id::text, 10, null);
  insert into public.notifications (user_id, actor_id, type) values (r.inviter_id, new.user_id, 'referral');
  return new;
exception when others then
  -- Bonussen må aldrig forhindre, at opslaget bliver gemt
  return new;
end; $$;
revoke execute on function public.referral_reward() from public, anon, authenticated;

drop trigger if exists posts_referral_reward on public.posts;
create trigger posts_referral_reward after insert on public.posts
  for each row execute function public.referral_reward();
