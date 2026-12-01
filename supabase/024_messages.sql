-- supabase/024_messages.sql
-- NY FIL. Beskeder mellem to brugere (indbakke).
-- Regler:
--   * Følger I hinanden, kan I skrive frit.
--   * Ellers bliver samtalen en beskedanmodning. Afsenderen kan sende højst 3 beskeder, indtil modtageren godkender.
--     Afviser modtageren, kan afsenderen ikke skrive mere i samtalen.
--   * Blokerede og bortviste kan ikke skrive. Blokerede ser ikke hinandens samtaler.
-- Realtime: nye beskeder og ændringer i samtaler sendes til de to deltagere (RLS gælder også for realtime).
-- Samtaler kan rapporteres (rapporttypen 'message' med samtalens id). Admin ser de seneste beskeder.
-- Kør hele filen én gang i Supabase → SQL Editor.

-- =========================================================
-- SAMTALER (én pr. par af brugere)
-- =========================================================
create table if not exists public.conversations (
  id               uuid primary key default gen_random_uuid(),
  user_a           uuid not null references public.profiles(id) on delete cascade,  -- altid den "mindste" id
  user_b           uuid not null references public.profiles(id) on delete cascade,
  status           text not null default 'active' check (status in ('active','request','declined')),
  requested_by     uuid references public.profiles(id) on delete set null,          -- hvem sendte anmodningen
  last_message_at  timestamptz,
  last_sender_id   uuid,
  last_preview     text,
  a_read_at        timestamptz,
  b_read_at        timestamptz,
  created_at       timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);
create index if not exists conversations_a_idx on public.conversations (user_a, last_message_at desc);
create index if not exists conversations_b_idx on public.conversations (user_b, last_message_at desc);

alter table public.conversations enable row level security;

-- Kun de to deltagere kan se samtalen, og ikke hvis de har blokeret hinanden.
-- Afviste anmodninger ses kun af den, der sendte dem (så de ikke ved, de er afvist).
drop policy if exists "conversations: læs egne" on public.conversations;
create policy "conversations: læs egne"
  on public.conversations for select to authenticated
  using (
    auth.uid() in (user_a, user_b)
    and not public.is_blocked_with(case when auth.uid() = user_a then user_b else user_a end)
    and (status <> 'declined' or requested_by = auth.uid())
  );
-- Ingen direkte insert/update/delete: det sker gennem funktionerne nedenfor.

-- =========================================================
-- BESKEDER
-- =========================================================
create table if not exists public.messages (
  id               bigint generated always as identity primary key,
  conversation_id  uuid not null references public.conversations(id) on delete cascade,
  sender_id        uuid not null references public.profiles(id) on delete cascade,
  body             text not null check (char_length(trim(body)) between 1 and 2000),
  created_at       timestamptz not null default now()
);
create index if not exists messages_conversation_idx on public.messages (conversation_id, created_at);

alter table public.messages enable row level security;

-- Hjælp: er jeg deltager i samtalen (og må se den)?
create or replace function public.can_view_conversation(cid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.conversations c
    where c.id = cid
      and auth.uid() in (c.user_a, c.user_b)
      and not public.is_blocked_with(case when auth.uid() = c.user_a then c.user_b else c.user_a end)
      and (c.status <> 'declined' or c.requested_by = auth.uid())
  );
$$;
grant execute on function public.can_view_conversation(uuid) to authenticated;

-- Hjælp: må jeg skrive i samtalen lige nu?
create or replace function public.can_send_message(cid uuid)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  c public.conversations;
  other uuid;
begin
  select * into c from public.conversations where id = cid;
  if not found or auth.uid() not in (c.user_a, c.user_b) then return false; end if;
  other := case when auth.uid() = c.user_a then c.user_b else c.user_a end;
  if public.is_blocked_with(other) or public.is_banned(auth.uid()) then return false; end if;
  if c.status = 'active' then return true; end if;
  -- Anmodning: kun afsenderen, og højst 3 beskeder før svar
  if c.status = 'request' and c.requested_by = auth.uid() then
    return (select count(*) from public.messages m where m.conversation_id = cid) < 3;
  end if;
  return false;
end; $$;
grant execute on function public.can_send_message(uuid) to authenticated;

drop policy if exists "messages: læs i egne samtaler" on public.messages;
create policy "messages: læs i egne samtaler"
  on public.messages for select to authenticated
  using (public.can_view_conversation(conversation_id));

drop policy if exists "messages: skriv" on public.messages;
create policy "messages: skriv"
  on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.can_send_message(conversation_id));
-- Beskeder kan ikke rettes eller slettes af brugerne (admins sletter via rapporter).

-- Ny besked: opdater samtalens seneste besked, og afsenderen har læst
create or replace function public.messages_after_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.conversations c set
    last_message_at = new.created_at,
    last_sender_id  = new.sender_id,
    last_preview    = left(regexp_replace(new.body, '\s+', ' ', 'g'), 120),
    a_read_at = case when new.sender_id = c.user_a then new.created_at else c.a_read_at end,
    b_read_at = case when new.sender_id = c.user_b then new.created_at else c.b_read_at end
  where c.id = new.conversation_id;
  return new;
end; $$;

drop trigger if exists messages_after_insert on public.messages;
create trigger messages_after_insert after insert on public.messages
  for each row execute function public.messages_after_insert();

-- =========================================================
-- FUNKTIONER
-- =========================================================

-- Start (eller find) en samtale med en anden bruger. Returnerer samtalens id.
create or replace function public.start_conversation(p_other uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  a uuid;
  b uuid;
  cid uuid;
  mutual boolean;
begin
  if me is null then raise exception 'Du skal være logget ind'; end if;
  if p_other is null or p_other = me then raise exception 'Ugyldig modtager'; end if;
  if not exists (select 1 from public.profiles where id = p_other) then raise exception 'Brugeren findes ikke'; end if;
  if public.is_banned(me) then raise exception 'Du kan ikke sende beskeder'; end if;
  if public.is_blocked_with(p_other) then raise exception 'Du kan ikke skrive til denne bruger'; end if;

  a := least(me, p_other);
  b := greatest(me, p_other);
  select id into cid from public.conversations where user_a = a and user_b = b;
  if cid is not null then return cid; end if;

  mutual := exists (select 1 from public.follows where follower_id = me and following_id = p_other)
        and exists (select 1 from public.follows where follower_id = p_other and following_id = me);

  insert into public.conversations (user_a, user_b, status, requested_by)
  values (a, b, case when mutual then 'active' else 'request' end, case when mutual then null else me end)
  returning id into cid;
  return cid;
end; $$;
revoke execute on function public.start_conversation(uuid) from public, anon;
grant execute on function public.start_conversation(uuid) to authenticated;

-- Svar på en beskedanmodning (kun modtageren)
create or replace function public.respond_message_request(p_conversation uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.conversations
  set status = case when p_accept then 'active' else 'declined' end
  where id = p_conversation
    and status = 'request'
    and requested_by is distinct from auth.uid()
    and auth.uid() in (user_a, user_b);
  if not found then raise exception 'Anmodningen findes ikke'; end if;
end; $$;
revoke execute on function public.respond_message_request(uuid, boolean) from public, anon;
grant execute on function public.respond_message_request(uuid, boolean) to authenticated;

-- Marker en samtale som læst
create or replace function public.mark_conversation_read(p_conversation uuid)
returns void language sql security definer set search_path = '' as $$
  update public.conversations set
    a_read_at = case when auth.uid() = user_a then now() else a_read_at end,
    b_read_at = case when auth.uid() = user_b then now() else b_read_at end
  where id = p_conversation and auth.uid() in (user_a, user_b);
$$;
revoke execute on function public.mark_conversation_read(uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;

-- Antal ulæste samtaler (til tallet i menuen). Anmodninger til mig tæller med.
create or replace function public.unread_conversations()
returns int language sql stable security definer set search_path = '' as $$
  select count(*)::int
  from public.conversations c
  where auth.uid() in (c.user_a, c.user_b)
    and c.last_message_at is not null
    and c.last_sender_id is distinct from auth.uid()
    and c.status <> 'declined'
    and not public.is_blocked_with(case when auth.uid() = c.user_a then c.user_b else c.user_a end)
    and c.last_message_at > coalesce(case when auth.uid() = c.user_a then c.a_read_at else c.b_read_at end, 'epoch'::timestamptz);
$$;
revoke execute on function public.unread_conversations() from public, anon;
grant execute on function public.unread_conversations() to authenticated;

-- =========================================================
-- REALTIME (nye beskeder og opdaterede samtaler)
-- =========================================================
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'messages') then
      alter publication supabase_realtime add table public.messages;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'conversations') then
      alter publication supabase_realtime add table public.conversations;
    end if;
  end if;
end $$;

-- =========================================================
-- RAPPORTER: beskeder kan rapporteres
-- =========================================================
alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports
  add constraint reports_target_type_check
  check (target_type in ('post','comment','user','group','auction','article_comment','message'));

-- Samme som 023 (nulstiller kun ved oprettelse), nu også med beskeder.
-- Admins skal kunne se den rapporterede besked, selv om de ikke er med i samtalen: det sker med service-nøglen i admin.
create or replace function public.reports_fill_target_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    new.target_type := old.target_type;
    new.target_id := old.target_id;
    new.target_user_id := old.target_user_id;
    return new;
  end if;

  new.target_user_id := case new.target_type
    when 'post'            then (select user_id from public.posts where id = new.target_id)
    when 'comment'         then (select user_id from public.post_comments where id = new.target_id)
    when 'user'            then new.target_id
    when 'group'           then (select created_by from public.groups where id = new.target_id)
    when 'auction'         then (select seller_id from public.auctions where id = new.target_id)
    when 'article_comment' then (select user_id from public.article_comments where id = new.target_id)
    -- 'message' peger på samtalen (target_id = samtalens id); den rapporterede er den anden deltager
    when 'message'         then (select case when c.user_a = new.reporter_id then c.user_b else c.user_a end
                                 from public.conversations c where c.id = new.target_id)
  end;
  new.status := 'open';
  new.resolved_by := null;
  new.resolved_at := null;
  new.resolution_note := null;
  return new;
end; $$;

-- Interne funktioner kan ikke kaldes direkte
revoke execute on function public.messages_after_insert() from public, anon, authenticated;
revoke execute on function public.reports_fill_target_user() from public, anon, authenticated;
