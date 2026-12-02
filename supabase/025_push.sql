-- supabase/025_push.sql
-- NY FIL. Push-notifikationer til telefonen (PWA).
--   * Tabellen push_subscriptions gemmer hver enheds push-adresse (én række pr. telefon/browser).
--   * Når der kommer en ny notifikation eller besked, kalder databasen https://fiskoman.dk/api/push,
--     som sender pushet. Kaldet er beskyttet af en hemmelig nøgle, der ligger i Supabase Vault.
--   * Fejler kaldet, sker der ingenting – notifikationen og beskeden bliver altid gemt.
-- Kør hele filen én gang i Supabase → SQL Editor.
-- Bagefter: kør linjen nederst i filen for at se den hemmelige nøgle, og læg den i Vercel som PUSH_WEBHOOK_SECRET.

create extension if not exists pg_net with schema extensions;

-- =========================================================
-- PUSH-ABONNEMENTER (én pr. enhed)
-- =========================================================
create table if not exists public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  user_agent  text,
  created_at  timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists "push: læs egne" on public.push_subscriptions;
create policy "push: læs egne"
  on public.push_subscriptions for select to authenticated
  using (user_id = auth.uid());
-- Oprettelse og sletning sker gennem funktionerne nedenfor.

-- Gem (eller flyt) denne enheds abonnement til den bruger, der er logget ind
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_user_agent text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Ikke logget ind';
  end if;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  on conflict (endpoint) do update set
    user_id = excluded.user_id,
    p256dh = excluded.p256dh,
    auth = excluded.auth,
    user_agent = excluded.user_agent,
    created_at = now();
end; $$;
revoke execute on function public.save_push_subscription(text, text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;

-- Slå push fra på denne enhed
create or replace function public.delete_push_subscription(p_endpoint text)
returns void language sql security definer set search_path = '' as $$
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
$$;
revoke execute on function public.delete_push_subscription(text) from public, anon;
grant execute on function public.delete_push_subscription(text) to authenticated;

-- =========================================================
-- HEMMELIGHEDER I VAULT (adresse og nøgle til /api/push)
-- =========================================================
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'push_webhook_url') then
    perform vault.create_secret('https://fiskoman.dk/api/push', 'push_webhook_url', 'Adressen databasen kalder for at sende push');
  end if;
  if not exists (select 1 from vault.secrets where name = 'push_webhook_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'push_webhook_secret', 'Delt nøgle mellem Supabase og /api/push (PUSH_WEBHOOK_SECRET i Vercel)');
  end if;
end $$;

-- =========================================================
-- TRIGGER: ny notifikation eller besked → kald /api/push
-- =========================================================
create or replace function public.push_dispatch()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_url text;
  v_secret text;
  v_recipient uuid;
begin
  -- Hvem skal have pushet?
  if tg_table_name = 'notifications' then
    v_recipient := new.user_id;
  elsif tg_table_name = 'messages' then
    select case when c.user_a = new.sender_id then c.user_b else c.user_a end
      into v_recipient
      from public.conversations c
      where c.id = new.conversation_id;
  end if;

  -- Kun hvis modtageren har slået push til på mindst én enhed
  if v_recipient is null or not exists (select 1 from public.push_subscriptions where user_id = v_recipient) then
    return new;
  end if;

  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'push_webhook_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'push_webhook_secret';
  if v_url is null or v_secret is null then
    return new;
  end if;

  perform net.http_post(
    url := v_url,
    body := jsonb_build_object('table', tg_table_name, 'id', new.id),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', v_secret),
    timeout_milliseconds := 5000
  );
  return new;
exception when others then
  -- Push må aldrig forhindre, at notifikationen eller beskeden bliver gemt
  return new;
end; $$;
revoke execute on function public.push_dispatch() from public, anon, authenticated;

drop trigger if exists notifications_push on public.notifications;
create trigger notifications_push after insert on public.notifications
  for each row execute function public.push_dispatch();

drop trigger if exists messages_push on public.messages;
create trigger messages_push after insert on public.messages
  for each row execute function public.push_dispatch();

-- =========================================================
-- KØR DENNE LINJE BAGEFTER (alene) og kopiér nøglen til Vercel som PUSH_WEBHOOK_SECRET:
-- select decrypted_secret from vault.decrypted_secrets where name = 'push_webhook_secret';
-- =========================================================
