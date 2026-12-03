-- supabase/030_support.sql
-- NY FIL. Henvendelser fra kontaktformularen på /support.
-- Kun serveren (service role) skriver og læser. Ingen adgang for almindelige brugere.

create table if not exists public.support_messages (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.profiles(id) on delete set null,
  name        text not null check (char_length(trim(name)) between 1 and 80),
  email       text not null check (char_length(email) <= 200),
  topic       text not null check (topic in ('spoergsmaal','fejl','konto','virksomhed','forslag','andet')),
  message     text not null check (char_length(trim(message)) between 10 and 4000),
  page        text check (char_length(page) <= 300),
  user_agent  text check (char_length(user_agent) <= 400),
  status      text not null default 'ny' check (status in ('ny','besvaret','lukket')),
  created_at  timestamptz not null default now()
);

create index if not exists support_messages_created_idx on public.support_messages (created_at desc);
create index if not exists support_messages_email_idx on public.support_messages (lower(email), created_at desc);

alter table public.support_messages enable row level security;
-- Ingen policies: kun service role (serveren) kan læse og skrive.
