-- supabase/023_fix_report_status.sql
-- NY FIL. Rettelse: rapporter kunne ikke afsluttes eller afvises i admin.
-- Funktionen, der udfylder rapporten, nulstillede status til "åben" ved HVER ændring, ikke kun når rapporten oprettes.
-- Nu sker nulstillingen kun ved oprettelse. Kør hele filen én gang i Supabase → SQL Editor. Ingen ny kode skal merges.

create or replace function public.reports_fill_target_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- Ændring af en eksisterende rapport (fx Løst/Afvis i admin): rør ikke status eller indhold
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
  end;
  new.status := 'open';
  new.resolved_by := null;
  new.resolved_at := null;
  new.resolution_note := null;
  return new;
end; $$;

revoke execute on function public.reports_fill_target_user() from public, anon, authenticated;
