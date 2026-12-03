-- supabase/033_virksomhed_admins.sql
-- NY FIL. Flere administratorer på en virksomhedsside. Kræver 028_virksomheder.sql og 032_auktion_mails.sql.
--  * Ejeren tilføjer en administrator med brugernavnet. Personen får en notifikation (og push).
--  * Ejeren kan fjerne administratorer. En administrator kan selv forlade siden. Ejeren kan ikke fjernes.
--  * Max 10 personer pr. side.
-- Kør hele filen én gang i Supabase → SQL Editor.

-- Ny notifikationstype: du er blevet administrator
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications
  add constraint notifications_type_check
  check (type in (
    'reaction','comment','tag','follow','share','badge','challenge','group_request','group_approved','flex_level',
    'auction_outbid','auction_won','auction_sold','auction_unsold','auction_message','auction_rating','auction_lost',
    'article_comment','referral','business_approved','business_rejected','business_admin'
  ));

-- Tilføj en administrator (kun ejeren)
create or replace function public.add_business_admin(p_business uuid, p_username text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  target uuid;
begin
  if me is null then raise exception 'Du skal være logget ind'; end if;
  if not exists (select 1 from public.business_members where business_id = p_business and user_id = me and role = 'owner') then
    raise exception 'Kun ejeren kan tilføje administratorer';
  end if;

  select id into target from public.profiles
  where username = lower(trim(both from ltrim(p_username, '@'))) and onboarded;
  if target is null then raise exception 'Brugeren findes ikke'; end if;
  if public.is_banned(target) then raise exception 'Brugeren kan ikke tilføjes'; end if;
  if exists (select 1 from public.business_members where business_id = p_business and user_id = target) then
    raise exception 'Personen er allerede administrator';
  end if;
  if (select count(*) from public.business_members where business_id = p_business) >= 10 then
    raise exception 'Der kan højst være 10 administratorer';
  end if;

  insert into public.business_members (business_id, user_id, role) values (p_business, target, 'admin');
  insert into public.notifications (user_id, actor_id, type, business_id) values (target, me, 'business_admin', p_business);
  return target;
end; $$;
revoke execute on function public.add_business_admin(uuid, text) from public, anon;
grant execute on function public.add_business_admin(uuid, text) to authenticated;

-- Fjern en administrator (ejeren), eller forlad siden selv. Ejeren kan ikke fjernes.
create or replace function public.remove_business_admin(p_business uuid, p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Du skal være logget ind'; end if;
  if not exists (select 1 from public.business_members where business_id = p_business and user_id = p_user and role = 'admin') then
    raise exception 'Personen er ikke administrator';
  end if;
  if p_user <> me
     and not exists (select 1 from public.business_members where business_id = p_business and user_id = me and role = 'owner') then
    raise exception 'Kun ejeren kan fjerne administratorer';
  end if;
  delete from public.business_members where business_id = p_business and user_id = p_user;
end; $$;
revoke execute on function public.remove_business_admin(uuid, uuid) from public, anon;
grant execute on function public.remove_business_admin(uuid, uuid) to authenticated;
