-- supabase/034_mail_samtykke.sql
-- NY FIL. Samtykke til nyhedsmails (markedsføring), som markedsføringslovens § 10 kræver.
--  * email_prefs: ét sæt valg pr. bruger. Nyhedsmails er SLÅET FRA, indtil brugeren selv siger ja.
--  * Vi gemmer hvornår og hvor samtykket blev givet, og den tekst brugeren sagde ja til (dokumentation).
--  * unsubscribe_token: hemmeligt link til afmelding uden login (/afmeld?t=...). Kan kun læses af brugeren selv og serveren.
-- Servicemails (adgangskode, support, auktioner man har budt på) kræver ikke samtykke og styres ikke her.
-- Kør hele filen én gang i Supabase → SQL Editor.

create table if not exists public.email_prefs (
  user_id            uuid primary key references public.profiles(id) on delete cascade,
  news               boolean not null default false,
  news_consent_at    timestamptz,           -- hvornår der senest blev sagt ja
  news_consent_text  text,                  -- den tekst der blev sagt ja til
  news_source        text check (news_source in ('opret', 'indstillinger')),
  news_revoked_at    timestamptz,           -- hvornår der senest blev sagt nej / afmeldt
  unsubscribe_token  uuid not null unique default gen_random_uuid(),
  updated_at         timestamptz not null default now()
);

alter table public.email_prefs enable row level security;

drop policy if exists "email_prefs: læs egne" on public.email_prefs;
create policy "email_prefs: læs egne"
  on public.email_prefs for select to authenticated
  using (user_id = auth.uid());
-- Ingen direkte insert/update: det sker gennem set_news_consent (så tidspunkt og tekst altid bliver gemt).

-- Sig ja eller nej til nyhedsmails
create or replace function public.set_news_consent(p_on boolean, p_source text, p_text text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Du skal være logget ind'; end if;
  if p_source not in ('opret', 'indstillinger') then raise exception 'Ugyldig kilde'; end if;

  insert into public.email_prefs (user_id) values (me) on conflict (user_id) do nothing;

  if p_on then
    update public.email_prefs set
      news = true,
      news_consent_at = now(),
      news_consent_text = left(p_text, 500),
      news_source = p_source,
      updated_at = now()
    where user_id = me;
  else
    update public.email_prefs set
      news = false,
      news_revoked_at = case when news then now() else news_revoked_at end,
      updated_at = now()
    where user_id = me;
  end if;
end; $$;
revoke execute on function public.set_news_consent(boolean, text, text) from public, anon;
grant execute on function public.set_news_consent(boolean, text, text) to authenticated;

-- Afmeld via linket i mailen (uden login). Returnerer true, hvis linket var gyldigt.
create or replace function public.unsubscribe_news(p_token uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.email_prefs set
    news = false,
    news_revoked_at = case when news then now() else news_revoked_at end,
    updated_at = now()
  where unsubscribe_token = p_token;
  return found;
end; $$;
grant execute on function public.unsubscribe_news(uuid) to anon, authenticated;
