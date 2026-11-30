-- supabase/020_fiskeskole.sql
-- NY FIL. Kør i Supabase → SQL Editor (efter 019).
-- FISKESKOLEN: artikler skrevet af admins i 5 kategorier. Alle kan læse udgivne artikler, også gæster.
-- Medlemmer kan kommentere, trykke "Nyttig", gemme artikler og dele dem i feedet.
-- Læste artikler tæller til badges: Skolebænken (5), Flittig elev (10) og Fiskeprofessor (25).
--
-- Tabeller: articles, article_comments, article_useful, article_saves, article_reads
-- Lager: article-images (kun admins kan lægge billeder op)
-- Funktioner: is_site_admin, can_view_article, count_article_view

-- =========================================================
-- HJÆLPEFUNKTION: er brugeren platform-admin?
-- =========================================================
create or replace function public.is_site_admin(uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.site_admins where user_id = uid);
$$;
grant execute on function public.is_site_admin(uuid) to anon, authenticated;

-- =========================================================
-- ARTIKLER
-- =========================================================
create table public.articles (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  category         text not null check (category in ('havoerredfiskeri','fluefiskeri','put-and-take','geddefiskeri','havfiskeri')),
  title            text not null check (char_length(trim(title)) between 5 and 120),
  teaser           text check (char_length(teaser) <= 300),
  body             text not null default '' check (char_length(body) <= 100000),   -- Markdown
  cover_path       text,                                                            -- sti i article-images
  cover_alt        text check (char_length(cover_alt) <= 200),
  tags             text[] not null default '{}',
  species_ids      smallint[] not null default '{}',
  level            text check (level in ('begynder','oevet','erfaren')),
  is_pillar        boolean not null default false,                                  -- kategoriens store guide
  status           text not null default 'draft' check (status in ('draft','published')),
  published_at     timestamptz,                                                     -- i fremtiden = planlagt
  seo_title        text check (char_length(seo_title) <= 70),
  seo_description  text check (char_length(seo_description) <= 170),
  reading_minutes  int not null default 1,
  author_id        uuid references public.profiles(id) on delete set null,
  views            int not null default 0,
  useful_count     int not null default 0,
  comment_count    int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index articles_public_idx   on public.articles (published_at desc) where status = 'published';
create index articles_category_idx on public.articles (category, published_at desc) where status = 'published';
create index articles_species_idx  on public.articles using gin (species_ids);
create index articles_tags_idx     on public.articles using gin (tags);
-- Højst én pillar-guide pr. kategori
create unique index articles_one_pillar_idx on public.articles (category) where is_pillar;

-- Læsetid, opdateret-tid og udgivelsestid sættes af databasen
create or replace function public.articles_before_write()
returns trigger language plpgsql set search_path = '' as $$
declare
  words int;
begin
  -- Kun tællere ændret (visninger, nyttig, kommentarer)? Så rør ikke "opdateret"
  if tg_op = 'UPDATE' and (new.slug, new.category, new.title, new.teaser, new.body, new.cover_path, new.cover_alt, new.tags,
      new.species_ids, new.level, new.is_pillar, new.status, new.published_at, new.seo_title, new.seo_description)
    is not distinct from (old.slug, old.category, old.title, old.teaser, old.body, old.cover_path, old.cover_alt, old.tags,
      old.species_ids, old.level, old.is_pillar, old.status, old.published_at, old.seo_title, old.seo_description) then
    return new;
  end if;

  words := coalesce(array_length(regexp_split_to_array(trim(coalesce(new.body, '')), '\s+'), 1), 0);
  new.reading_minutes := greatest(1, round(words / 200.0)::int);
  new.updated_at := now();
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  if tg_op = 'INSERT' then
    new.views := 0;
    new.useful_count := 0;
    new.comment_count := 0;
    new.created_at := now();
  end if;
  return new;
end; $$;

create trigger articles_before_write
  before insert or update on public.articles
  for each row execute function public.articles_before_write();

-- Må brugeren se artiklen? (udgivet og ikke planlagt i fremtiden, eller admin)
create or replace function public.can_view_article(aid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.articles a
    where a.id = aid
      and ((a.status = 'published' and a.published_at <= now()) or public.is_site_admin(auth.uid()))
  );
$$;
grant execute on function public.can_view_article(uuid) to anon, authenticated;

alter table public.articles enable row level security;

create policy "articles: læs udgivne"
  on public.articles for select
  using ((status = 'published' and published_at <= now()) or public.is_site_admin(auth.uid()));
create policy "articles: admin opretter"
  on public.articles for insert to authenticated
  with check (public.is_site_admin(auth.uid()));
create policy "articles: admin retter"
  on public.articles for update to authenticated
  using (public.is_site_admin(auth.uid())) with check (public.is_site_admin(auth.uid()));
create policy "articles: admin sletter"
  on public.articles for delete to authenticated
  using (public.is_site_admin(auth.uid()));

-- Visninger (alle kan tælle en visning op, også gæster)
create or replace function public.count_article_view(p_article uuid)
returns void language sql security definer set search_path = '' as $$
  update public.articles set views = views + 1
  where id = p_article and status = 'published' and published_at <= now();
$$;
grant execute on function public.count_article_view(uuid) to anon, authenticated;

-- =========================================================
-- BILLEDER (kun admins kan lægge op og slette)
-- =========================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('article-images', 'article-images', true, 5242880, array['image/webp','image/jpeg','image/png'])
on conflict (id) do nothing;

create policy "article-images: admin uploader"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'article-images' and public.is_site_admin(auth.uid()));
create policy "article-images: admin sletter"
  on storage.objects for delete to authenticated
  using (bucket_id = 'article-images' and public.is_site_admin(auth.uid()));
create policy "article-images: admin ser"
  on storage.objects for select to authenticated
  using (bucket_id = 'article-images' and public.is_site_admin(auth.uid()));

-- =========================================================
-- KOMMENTARER
-- =========================================================
create table public.article_comments (
  id          uuid primary key default gen_random_uuid(),
  article_id  uuid not null references public.articles(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  body        text not null check (char_length(trim(body)) between 1 and 1000),
  created_at  timestamptz not null default now()
);
create index article_comments_article_idx on public.article_comments (article_id, created_at);

alter table public.article_comments enable row level security;

create policy "article_comments: læs"
  on public.article_comments for select
  using (
    public.can_view_article(article_id)
    and (user_id = auth.uid() or (not public.is_banned(user_id) and not public.is_blocked_with(user_id)))
  );
create policy "article_comments: skriv"
  on public.article_comments for insert to authenticated
  with check (user_id = auth.uid() and public.can_view_article(article_id) and not public.is_banned(auth.uid()));
create policy "article_comments: slet egne (eller admin)"
  on public.article_comments for delete to authenticated
  using (user_id = auth.uid() or public.is_site_admin(auth.uid()));

-- =========================================================
-- NYTTIG, GEMT OG LÆST
-- =========================================================
create table public.article_useful (
  article_id  uuid not null references public.articles(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (article_id, user_id)
);
alter table public.article_useful enable row level security;
create policy "article_useful: læs egne" on public.article_useful for select to authenticated using (user_id = auth.uid());
create policy "article_useful: tilføj egne" on public.article_useful for insert to authenticated
  with check (user_id = auth.uid() and public.can_view_article(article_id));
create policy "article_useful: fjern egne" on public.article_useful for delete to authenticated using (user_id = auth.uid());

create table public.article_saves (
  article_id  uuid not null references public.articles(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (article_id, user_id)
);
create index article_saves_user_idx on public.article_saves (user_id, created_at desc);
alter table public.article_saves enable row level security;
create policy "article_saves: læs egne" on public.article_saves for select to authenticated using (user_id = auth.uid());
create policy "article_saves: gem egne" on public.article_saves for insert to authenticated
  with check (user_id = auth.uid() and public.can_view_article(article_id));
create policy "article_saves: fjern egne" on public.article_saves for delete to authenticated using (user_id = auth.uid());

create table public.article_reads (
  article_id  uuid not null references public.articles(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  read_at     timestamptz not null default now(),
  primary key (article_id, user_id)
);
alter table public.article_reads enable row level security;
create policy "article_reads: læs egne" on public.article_reads for select to authenticated using (user_id = auth.uid());
create policy "article_reads: markér læst" on public.article_reads for insert to authenticated
  with check (user_id = auth.uid() and public.can_view_article(article_id));

-- =========================================================
-- TÆLLERE (nyttig og kommentarer) holdes opdateret
-- =========================================================
create or replace function public.article_counts()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  aid uuid := coalesce(new.article_id, old.article_id);
begin
  if tg_table_name = 'article_useful' then
    update public.articles set useful_count = (select count(*) from public.article_useful where article_id = aid) where id = aid;
  else
    update public.articles set comment_count = (select count(*) from public.article_comments where article_id = aid) where id = aid;
  end if;
  return null;
end; $$;

create trigger article_useful_count after insert or delete on public.article_useful
  for each row execute function public.article_counts();
create trigger article_comments_count after insert or delete on public.article_comments
  for each row execute function public.article_counts();

-- =========================================================
-- NOTIFIKATION: ny kommentar på en artikel → forfatteren
-- =========================================================
alter table public.notifications add column if not exists article_id uuid references public.articles(id) on delete cascade;
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications
  add constraint notifications_type_check
  check (type in (
    'reaction','comment','tag','follow','share','badge','challenge','group_request','group_approved','flex_level',
    'auction_outbid','auction_won','auction_sold','auction_unsold','auction_message','auction_rating',
    'article_comment'
  ));

create or replace function public.article_comment_notify()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  author uuid;
begin
  select author_id into author from public.articles where id = new.article_id;
  if author is not null and author <> new.user_id then
    insert into public.notifications (user_id, actor_id, type, article_id)
    values (author, new.user_id, 'article_comment', new.article_id);
  end if;
  return new;
exception when others then
  return new;   -- en notifikation må aldrig stoppe en kommentar
end; $$;

create trigger article_comments_notify after insert on public.article_comments
  for each row execute function public.article_comment_notify();

-- =========================================================
-- BADGES for læste artikler
-- =========================================================
insert into public.badges (id, name, description, emoji, category, sort) values
  ('skole_5',  'Skolebænken',    'Læs 5 artikler i Fiskeskolen',  '📖', 'milepael', 90),
  ('skole_10', 'Flittig elev',   'Læs 10 artikler i Fiskeskolen', '🎓', 'milepael', 91),
  ('skole_25', 'Fiskeprofessor', 'Læs 25 artikler i Fiskeskolen', '🧠', 'milepael', 92)
on conflict (id) do nothing;

create or replace function public.article_read_badges()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  n int;
  b record;
begin
  select count(*) into n from public.article_reads where user_id = new.user_id;
  for b in
    select * from (values ('skole_5', 5), ('skole_10', 10), ('skole_25', 25)) as t(badge_id, need)
    where n >= need
  loop
    insert into public.user_badges (user_id, badge_id) values (new.user_id, b.badge_id) on conflict do nothing;
    if found then
      insert into public.notifications (user_id, actor_id, type, badge_id) values (new.user_id, new.user_id, 'badge', b.badge_id);
    end if;
  end loop;
  return new;
exception when others then
  return new;   -- et badge må aldrig stoppe "læst"
end; $$;

create trigger article_reads_badges after insert on public.article_reads
  for each row execute function public.article_read_badges();

-- =========================================================
-- DEL EN ARTIKEL I FEEDET (et opslag med et artikelkort)
-- =========================================================
alter table public.posts add column if not exists shared_article_id uuid references public.articles(id) on delete set null;
create index if not exists posts_shared_article_idx on public.posts (shared_article_id) where shared_article_id is not null;

create or replace function public.posts_validate_article_share()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.shared_article_id is not null and not exists (
    select 1 from public.articles where id = new.shared_article_id and status = 'published' and published_at <= now()
  ) then
    raise exception 'Artiklen kan ikke deles';
  end if;
  return new;
end; $$;

create trigger posts_validate_article_share
  before insert on public.posts
  for each row execute function public.posts_validate_article_share();

-- =========================================================
-- RAPPORTER: kommentarer på artikler kan rapporteres
-- =========================================================
alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports
  add constraint reports_target_type_check
  check (target_type in ('post','comment','user','group','auction','article_comment'));

create or replace function public.reports_fill_target_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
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

-- Interne funktioner kan ikke kaldes direkte
revoke execute on function public.articles_before_write() from public, anon, authenticated;
revoke execute on function public.article_counts() from public, anon, authenticated;
revoke execute on function public.article_comment_notify() from public, anon, authenticated;
revoke execute on function public.article_read_badges() from public, anon, authenticated;
revoke execute on function public.posts_validate_article_share() from public, anon, authenticated;
revoke execute on function public.reports_fill_target_user() from public, anon, authenticated;
