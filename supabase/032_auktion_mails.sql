-- supabase/032_auktion_mails.sql
-- NY FIL. Mails om auktioner: overbudt, vundet og tabt. Kræver 018_auctions.sql og 028_virksomheder.sql.
--  * Ny notifikationstype auction_lost: alle der bød, men ikke vandt, får besked når auktionen bliver solgt (udløb eller Køb nu).
--  * profiles.email_auctions: brugeren kan slå mails om auktioner fra under Indstillinger (standard: til).
--  * Selve mailen sendes af serveren (/api/push), når notifikationen oprettes.
-- Kør hele filen én gang i Supabase → SQL Editor.

-- Ny notifikationstype
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications
  add constraint notifications_type_check
  check (type in (
    'reaction','comment','tag','follow','share','badge','challenge','group_request','group_approved','flex_level',
    'auction_outbid','auction_won','auction_sold','auction_unsold','auction_message','auction_rating','auction_lost',
    'article_comment','referral','business_approved','business_rejected'
  ));

-- Valg: mails om auktioner
alter table public.profiles add column if not exists email_auctions boolean not null default true;

-- Når en auktion bliver solgt (udløb eller Køb nu): alle andre der bød, får besked om at de tabte
create or replace function public.auctions_notify_losers()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'sold' and old.status is distinct from 'sold' and new.winner_id is not null then
    insert into public.notifications (user_id, actor_id, type, auction_id)
    select distinct b.bidder_id, new.seller_id, 'auction_lost', new.id
    from public.auction_bids b
    where b.auction_id = new.id
      and b.bidder_id is not null
      and b.bidder_id <> new.winner_id
      and b.bidder_id <> new.seller_id;
  end if;
  return new;
end; $$;
revoke execute on function public.auctions_notify_losers() from public, anon, authenticated;

drop trigger if exists auctions_notify_losers on public.auctions;
create trigger auctions_notify_losers after update of status on public.auctions
  for each row execute function public.auctions_notify_losers();

-- =========================================================
-- PUSH-WEBHOOK: kald også serveren, når der skal sendes mail
-- =========================================================
-- Før blev serveren kun kaldt, hvis modtageren havde push slået til. Nu også ved:
--   * auktions-notifikationer der giver mail (overbudt, vundet, tabt)
--   * beskeder til @fiskomansupport (push til admins, se 031_support_tickets.sql)
create or replace function public.push_dispatch()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_url text;
  v_secret text;
  v_recipient uuid;
  v_force boolean := false;
begin
  -- Hvem skal have pushet?
  if tg_table_name = 'notifications' then
    v_recipient := new.user_id;
    v_force := new.type in ('auction_outbid', 'auction_won', 'auction_lost');
  elsif tg_table_name = 'messages' then
    select case when c.user_a = new.sender_id then c.user_b else c.user_a end
      into v_recipient
      from public.conversations c
      where c.id = new.conversation_id;
    v_force := v_recipient is not null and v_recipient = public.support_account_id();
  end if;

  -- Kun hvis modtageren har slået push til på mindst én enhed (eller der skal sendes mail / push til admins)
  if v_recipient is null or (not v_force and not exists (select 1 from public.push_subscriptions where user_id = v_recipient)) then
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
