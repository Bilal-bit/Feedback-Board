-- ════════════════════════════════════════════════════════════════════════
--  Feedback Board SaaS — full database schema
--  Run this once in the Supabase SQL Editor (Dashboard → SQL → New query).
--
--  Contents:
--    1. Tables           companies, boards, posts, votes, comments
--    2. Helper functions ownership checks used by RLS policies
--    3. Trigger          keeps posts.vote_count accurate
--    4. Row Level Security policies for every table
--    5. Realtime         add tables to the supabase_realtime publication
--
--  This script is idempotent where practical: it drops policies/triggers
--  before recreating them, so you can re-run it safely during development.
-- ════════════════════════════════════════════════════════════════════════

-- Needed for gen_random_uuid()
create extension if not exists pgcrypto;

-- ─────────────────────────────────────────────────────────────
-- 1. TABLES
-- ─────────────────────────────────────────────────────────────

create table if not exists public.companies (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null,
  owner_id           uuid not null references auth.users (id) on delete cascade,
  plan               text not null default 'free' check (plan in ('free', 'pro')),
  stripe_customer_id text,
  created_at         timestamptz not null default now()
);

create table if not exists public.boards (
  id         uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  slug       text not null unique,
  name       text not null,
  is_public  boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id          uuid primary key default gen_random_uuid(),
  board_id    uuid not null references public.boards (id) on delete cascade,
  author_id   uuid references auth.users (id) on delete set null,
  title       text not null,
  description text,
  status      text not null default 'open'
                check (status in ('open', 'planned', 'in_progress', 'done', 'declined')),
  vote_count  int not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists public.votes (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id) -- one vote per user per post
);

create table if not exists public.comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts (id) on delete cascade,
  author_id  uuid not null references auth.users (id) on delete cascade,
  body       text not null,
  created_at timestamptz not null default now()
);

-- Helpful indexes for common access patterns
create index if not exists idx_boards_company   on public.boards (company_id);
create index if not exists idx_posts_board       on public.posts (board_id);
create index if not exists idx_posts_status      on public.posts (board_id, status);
create index if not exists idx_votes_post        on public.votes (post_id);
create index if not exists idx_votes_user        on public.votes (user_id);
create index if not exists idx_comments_post     on public.comments (post_id);

-- ─────────────────────────────────────────────────────────────
-- 2. HELPER FUNCTIONS
--    SECURITY DEFINER so RLS on the referenced tables does not
--    cause infinite recursion when a policy calls these.
-- ─────────────────────────────────────────────────────────────

-- True if the given board belongs to a company owned by the current user.
create or replace function public.is_board_owner(board uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from boards b
    join companies c on c.id = b.company_id
    where b.id = board
      and c.owner_id = auth.uid()
  );
$$;

-- True if the given board is public (used by anonymous SELECT policies).
create or replace function public.is_board_public(board uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from boards b where b.id = board and b.is_public = true
  );
$$;

-- True if the post lives on a board the current user owns.
create or replace function public.is_post_board_owner(post uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from posts p
    join boards b   on b.id = p.board_id
    join companies c on c.id = b.company_id
    where p.id = post
      and c.owner_id = auth.uid()
  );
$$;

-- True if the post lives on a public board.
create or replace function public.is_post_on_public_board(post uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from posts p
    join boards b on b.id = p.board_id
    where p.id = post and b.is_public = true
  );
$$;

-- ─────────────────────────────────────────────────────────────
-- 3. VOTE COUNT TRIGGER
--    Keeps posts.vote_count exactly in sync with the votes table.
--    The client never writes vote_count directly.
-- ─────────────────────────────────────────────────────────────

create or replace function public.handle_vote_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update posts set vote_count = vote_count + 1 where id = new.post_id;
    return new;
  elsif tg_op = 'DELETE' then
    update posts set vote_count = greatest(vote_count - 1, 0) where id = old.post_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_vote_change on public.votes;
create trigger trg_vote_change
  after insert or delete on public.votes
  for each row execute function public.handle_vote_change();

-- Guard the post status: only the board owner may change posts.status.
-- This runs with the caller's privileges (SECURITY INVOKER, the default for
-- plpgsql triggers) but uses the SECURITY DEFINER helper to test ownership.
-- An author editing their own post's title/description is unaffected because
-- they leave status unchanged.
create or replace function public.guard_post_status()
returns trigger
language plpgsql
as $$
begin
  if new.status is distinct from old.status then
    if not public.is_post_board_owner(old.id) then
      raise exception 'Only the board owner may change post status'
        using errcode = '42501'; -- insufficient_privilege
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_post_status on public.posts;
create trigger trg_guard_post_status
  before update on public.posts
  for each row execute function public.guard_post_status();

-- ─────────────────────────────────────────────────────────────
-- 4. ROW LEVEL SECURITY
-- ─────────────────────────────────────────────────────────────

alter table public.companies enable row level security;
alter table public.boards    enable row level security;
alter table public.posts     enable row level security;
alter table public.votes     enable row level security;
alter table public.comments  enable row level security;

-- ─── companies ──────────────────────────────────────────────
drop policy if exists companies_select_own on public.companies;
create policy companies_select_own on public.companies
  for select using (owner_id = auth.uid());

drop policy if exists companies_insert_own on public.companies;
create policy companies_insert_own on public.companies
  for insert with check (owner_id = auth.uid());

drop policy if exists companies_update_own on public.companies;
create policy companies_update_own on public.companies
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists companies_delete_own on public.companies;
create policy companies_delete_own on public.companies
  for delete using (owner_id = auth.uid());

-- ─── boards ─────────────────────────────────────────────────
-- Anyone (including anon) may read public boards; owners read all theirs.
drop policy if exists boards_select_public_or_owner on public.boards;
create policy boards_select_public_or_owner on public.boards
  for select using (
    is_public = true
    or exists (
      select 1 from companies c
      where c.id = boards.company_id and c.owner_id = auth.uid()
    )
  );

-- Only the owning company's owner may create boards.
drop policy if exists boards_insert_owner on public.boards;
create policy boards_insert_owner on public.boards
  for insert with check (
    exists (
      select 1 from companies c
      where c.id = boards.company_id and c.owner_id = auth.uid()
    )
  );

drop policy if exists boards_update_owner on public.boards;
create policy boards_update_owner on public.boards
  for update using (
    exists (
      select 1 from companies c
      where c.id = boards.company_id and c.owner_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from companies c
      where c.id = boards.company_id and c.owner_id = auth.uid()
    )
  );

drop policy if exists boards_delete_owner on public.boards;
create policy boards_delete_owner on public.boards
  for delete using (
    exists (
      select 1 from companies c
      where c.id = boards.company_id and c.owner_id = auth.uid()
    )
  );

-- ─── posts ──────────────────────────────────────────────────
-- Read: anyone may read posts on a public board; board owner reads all.
drop policy if exists posts_select_public_or_owner on public.posts;
create policy posts_select_public_or_owner on public.posts
  for select using (
    public.is_board_public(board_id) or public.is_board_owner(board_id)
  );

-- Insert: any authenticated user may submit, on a public board, as themselves.
drop policy if exists posts_insert_authenticated on public.posts;
create policy posts_insert_authenticated on public.posts
  for insert with check (
    auth.uid() is not null
    and author_id = auth.uid()
    and public.is_board_public(board_id)
  );

-- Update: author OR board owner may update.
-- The `status` column is additionally guarded by the trg_guard_post_status
-- trigger below, which rejects any status change made by a non-owner. RLS
-- alone cannot compare OLD vs NEW reliably inside WITH CHECK, so we enforce
-- the status rule at the trigger level — defense in depth.
drop policy if exists posts_update_author_or_owner on public.posts;
create policy posts_update_author_or_owner on public.posts
  for update using (
    author_id = auth.uid() or public.is_post_board_owner(id)
  ) with check (
    author_id = auth.uid() or public.is_post_board_owner(id)
  );

-- Delete: author OR board owner.
drop policy if exists posts_delete_author_or_owner on public.posts;
create policy posts_delete_author_or_owner on public.posts
  for delete using (
    author_id = auth.uid() or public.is_post_board_owner(id)
  );

-- ─── votes ──────────────────────────────────────────────────
-- A user reads their own votes (to know what they've upvoted).
drop policy if exists votes_select_own on public.votes;
create policy votes_select_own on public.votes
  for select using (user_id = auth.uid());

-- A user may insert a vote only as themselves, only on a public board.
drop policy if exists votes_insert_own on public.votes;
create policy votes_insert_own on public.votes
  for insert with check (
    user_id = auth.uid() and public.is_post_on_public_board(post_id)
  );

-- A user may remove only their own vote.
drop policy if exists votes_delete_own on public.votes;
create policy votes_delete_own on public.votes
  for delete using (user_id = auth.uid());

-- ─── comments ───────────────────────────────────────────────
drop policy if exists comments_select_public_or_owner on public.comments;
create policy comments_select_public_or_owner on public.comments
  for select using (
    public.is_post_on_public_board(post_id) or public.is_post_board_owner(post_id)
  );

drop policy if exists comments_insert_own on public.comments;
create policy comments_insert_own on public.comments
  for insert with check (
    auth.uid() is not null
    and author_id = auth.uid()
    and public.is_post_on_public_board(post_id)
  );

-- Author or board owner may delete a comment.
drop policy if exists comments_delete_author_or_owner on public.comments;
create policy comments_delete_author_or_owner on public.comments
  for delete using (
    author_id = auth.uid() or public.is_post_board_owner(post_id)
  );

-- ─────────────────────────────────────────────────────────────
-- 5. REALTIME
--    Add posts + votes to the realtime publication so the public
--    board can live-update vote counts across open tabs.
-- ─────────────────────────────────────────────────────────────

do $$
begin
  if not exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    create publication supabase_realtime;
  end if;
end $$;

alter publication supabase_realtime add table public.posts;
alter publication supabase_realtime add table public.votes;

-- Ensure UPDATE payloads carry enough info for the client to reconcile.
alter table public.posts replica identity full;

-- ════════════════════════════════════════════════════════════════════════
--  Done. Verify with:
--    select tablename, policyname from pg_policies where schemaname='public';
-- ════════════════════════════════════════════════════════════════════════
