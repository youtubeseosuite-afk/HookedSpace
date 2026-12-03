-- supabase/035_ugemail.sql
-- NY FIL. Ugentlig nyhedsmail ("Ugen på FiskoMan"). Kræver 034_mail_samtykke.sql.
-- Gemmer hvornår den sidst blev sendt til hver modtager, så ingen får den to gange samme uge.
-- Kør i Supabase → SQL Editor.

alter table public.email_prefs add column if not exists last_digest_at timestamptz;
create index if not exists email_prefs_news_idx on public.email_prefs (news) where news;
