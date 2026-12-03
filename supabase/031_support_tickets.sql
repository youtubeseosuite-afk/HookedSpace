-- supabase/031_support_tickets.sql
-- NY FIL. Ticket-system for support, bygget på Beskeder. Kræver 024_messages.sql og 030_support.sql.
--
--  * Supportkontoen er profilen @fiskomansupport.
--  * Samtaler med supportkontoen er altid åbne (ingen beskedanmodning og ingen grænse på 3 beskeder).
--  * Hver henvendelse er en ticket (support_messages). Brugere med profil får svar i Beskeder, gæster på mail.
--  * Skriver en bruger til @fiskomansupport, får ticketen status "ny". Findes der ingen åben ticket, oprettes en.
--  * Svarer support i samtalen, får ticketen status "besvaret".
--
-- Kør hele filen én gang i Supabase → SQL Editor.

-- =========================================================
-- TICKETS: kobling til samtalen
-- =========================================================
alter table public.support_messages
  add column if not exists conversation_id uuid references public.conversations(id) on delete set null,
  add column if not exists updated_at timestamptz not null default now();

-- Beskeder skrevet direkte i Beskeder kan være korte ("hej")
alter table public.support_messages drop constraint if exists support_messages_message_check;
alter table public.support_messages add constraint support_messages_message_check
  check (char_length(trim(message)) between 1 and 4000);

create index if not exists support_messages_conversation_idx on public.support_messages (conversation_id);
create index if not exists support_messages_status_idx on public.support_messages (status, updated_at desc);

-- =========================================================
-- SVAR PÅ MAIL (til gæster uden profil)
-- =========================================================
create table if not exists public.support_replies (
  id          uuid primary key default gen_random_uuid(),
  message_id  uuid not null references public.support_messages(id) on delete cascade,
  admin_id    uuid references public.profiles(id) on delete set null,
  body        text not null check (char_length(trim(body)) between 1 and 8000),
  sent        boolean not null default false,   -- false hvis mailen ikke kunne sendes
  created_at  timestamptz not null default now()
);
create index if not exists support_replies_message_idx on public.support_replies (message_id, created_at);
alter table public.support_replies enable row level security;
-- Ingen policies: kun serveren (service role) læser og skriver.

-- =========================================================
-- SUPPORTKONTOEN
-- =========================================================
create or replace function public.support_account_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.profiles where username = 'fiskomansupport' limit 1;
$$;
grant execute on function public.support_account_id() to authenticated, anon;

-- Samtaler med support er altid åbne
create or replace function public.conversations_support_open()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  sup uuid := public.support_account_id();
begin
  if sup is not null and sup in (new.user_a, new.user_b) then
    new.status := 'active';
    new.requested_by := null;
  end if;
  return new;
end; $$;

drop trigger if exists conversations_support_open on public.conversations;
create trigger conversations_support_open before insert on public.conversations
  for each row execute function public.conversations_support_open();

-- Åbn allerede eksisterende samtaler med support
update public.conversations
set status = 'active', requested_by = null
where public.support_account_id() in (user_a, user_b) and status <> 'active';

-- =========================================================
-- NY BESKED I EN SUPPORTSAMTALE → OPDATER TICKETEN
-- =========================================================
create or replace function public.messages_support_ticket()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  sup uuid := public.support_account_id();
  c public.conversations;
  t uuid;
  p record;
  mail text;
begin
  if sup is null then return new; end if;
  select * into c from public.conversations where id = new.conversation_id;
  if c.id is null or sup not in (c.user_a, c.user_b) then return new; end if;

  -- Seneste ticket i samtalen, der ikke er lukket
  select id into t from public.support_messages
  where conversation_id = c.id and status <> 'lukket'
  order by created_at desc limit 1;

  if new.sender_id = sup then
    if t is not null then
      update public.support_messages set status = 'besvaret', updated_at = now() where id = t;
    end if;
  elsif t is not null then
    update public.support_messages set status = 'ny', updated_at = now() where id = t;
  else
    -- Første besked (eller ny efter en lukket ticket): opret en ticket
    select display_name, username into p from public.profiles where id = new.sender_id;
    select email into mail from auth.users where id = new.sender_id;
    insert into public.support_messages (user_id, name, email, topic, message, conversation_id, status)
    values (
      new.sender_id,
      left(coalesce(p.display_name, p.username, 'Bruger'), 80),
      coalesce(mail, 'ukendt@fiskoman.dk'),
      'andet',
      left(new.body, 4000),
      c.id,
      'ny'
    );
  end if;
  return new;
end; $$;
revoke execute on function public.messages_support_ticket() from public, anon, authenticated;

drop trigger if exists messages_support_ticket on public.messages;
create trigger messages_support_ticket after insert on public.messages
  for each row execute function public.messages_support_ticket();
