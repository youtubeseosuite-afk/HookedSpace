-- supabase/047_affiliate_priser.sql
-- NY FIL. Aktuelle priser fra affiliate-butikker (Nordic Anglers), så priserne i købsguiderne altid passer.
-- Opdateres hver morgen af /api/cron/priser. Artiklerne henter prisen via en kode i teksten: {{pris:handle:variant|reservepris}}.

create table if not exists public.affiliate_prices (
  shop text not null default 'nordicanglers.com',
  handle text not null,
  variant text not null,
  price numeric not null,
  compare_at numeric,
  available boolean not null default true,
  checked_at timestamptz not null default now(),
  primary key (shop, handle, variant)
);

alter table public.affiliate_prices enable row level security;

-- Alle må læse priserne (de vises på offentlige sider). Kun service role (cron-jobbet) skriver.
drop policy if exists "affiliate_prices kan læses af alle" on public.affiliate_prices;
create policy "affiliate_prices kan læses af alle" on public.affiliate_prices for select using (true);
