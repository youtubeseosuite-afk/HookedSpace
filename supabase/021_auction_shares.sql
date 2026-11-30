-- supabase/021_auction_shares.sql
-- NY FIL. Del en auktion fra GrejAuktionen i feedet: et opslag kan pege på en auktion (vises som et auktionskort).
-- Kun aktive auktioner kan deles. Slettes auktionen, bliver opslaget stående uden kort.
-- Kør hele filen én gang i Supabase → SQL Editor.

alter table public.posts add column if not exists shared_auction_id uuid references public.auctions(id) on delete set null;
create index if not exists posts_shared_auction_idx on public.posts (shared_auction_id) where shared_auction_id is not null;

create or replace function public.posts_validate_auction_share()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.shared_auction_id is not null and not exists (
    select 1 from public.auctions where id = new.shared_auction_id and status = 'active' and ends_at > now()
  ) then
    raise exception 'Auktionen kan ikke deles';
  end if;
  return new;
end; $$;

drop trigger if exists posts_validate_auction_share on public.posts;
create trigger posts_validate_auction_share
  before insert on public.posts
  for each row execute function public.posts_validate_auction_share();

revoke execute on function public.posts_validate_auction_share() from public, anon, authenticated;
