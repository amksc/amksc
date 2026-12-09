-- =====================================================================
-- 더행복한교회 회원 게시판 설정
-- Supabase 대시보드 → SQL Editor 에 이 파일 전체를 붙여 넣고 Run 을 누르세요.
-- 여러 번 실행해도 괜찮습니다.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. 회원 정보
--    status: pending(승인 대기) / approved(승인) / rejected(거절)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  name       text not null default '',
  email      text not null default '',
  status     text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  is_admin   boolean not null default false,
  created_at timestamptz not null default now()
);

-- 회원가입하면 승인 대기 상태로 회원 정보를 자동으로 만듭니다.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, email)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)), 40),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 권한 확인용 함수
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin and status = 'approved' from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_approved()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select status = 'approved' from public.profiles where id = auth.uid()), false)
$$;

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_self_or_admin" on public.profiles;
create policy "profiles_select_self_or_admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

-- 회원 정보는 아래 관리자 함수로만 바꿀 수 있습니다. (본인이 직접 승인 상태를 바꾸지 못하게)
revoke insert, update, delete on public.profiles from anon, authenticated;
revoke select on public.profiles from anon;

-- 관리자: 회원 승인 / 거절 / 승인 취소
create or replace function public.set_member_status(member uuid, new_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception '관리자만 할 수 있습니다.';
  end if;
  if new_status not in ('pending', 'approved', 'rejected') then
    raise exception '잘못된 상태 값입니다.';
  end if;
  if member = auth.uid() then
    raise exception '본인의 상태는 바꿀 수 없습니다.';
  end if;
  update public.profiles
     set status = new_status,
         is_admin = case when new_status = 'approved' then is_admin else false end
   where id = member;
end $$;

-- 관리자: 다른 회원을 관리자로 지정 / 해제
create or replace function public.set_member_admin(member uuid, make_admin boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception '관리자만 할 수 있습니다.';
  end if;
  if member = auth.uid() then
    raise exception '본인의 관리자 권한은 바꿀 수 없습니다.';
  end if;
  update public.profiles
     set is_admin = make_admin
   where id = member and (status = 'approved' or make_admin = false);
end $$;

revoke execute on function public.set_member_status(uuid, text) from public, anon;
revoke execute on function public.set_member_admin(uuid, boolean) from public, anon;
grant execute on function public.set_member_status(uuid, text) to authenticated;
grant execute on function public.set_member_admin(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- 2. 게시글
--    누구나 읽을 수 있고, 승인된 회원만 쓸 수 있습니다.
--    회원만 읽게 하려면 아래 "posts_select_all" 정책의 using (true) 를
--    using (public.is_approved()) 로 바꾸세요. (첨부 파일도 함께 바꿔야 합니다: 4번 참고)
-- ---------------------------------------------------------------------
create table if not exists public.posts (
  id          bigint generated always as identity primary key,
  author_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  author_name text not null default '',
  title       text not null check (char_length(trim(title)) between 1 and 120),
  body        text not null default '' check (char_length(body) <= 10000),
  created_at  timestamptz not null default now()
);
create index if not exists posts_created_at_idx on public.posts (created_at desc);

-- 글쓴이 정보는 로그인한 사람으로 자동 기록합니다. (다른 사람 이름으로 쓰지 못하게)
create or replace function public.set_post_author()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.author_id   := auth.uid();
  new.author_name := coalesce((select name from public.profiles where id = auth.uid()), '');
  new.created_at  := now();
  return new;
end $$;

drop trigger if exists posts_set_author on public.posts;
create trigger posts_set_author
  before insert on public.posts
  for each row execute function public.set_post_author();

alter table public.posts enable row level security;

drop policy if exists "posts_select_all" on public.posts;
create policy "posts_select_all" on public.posts
  for select using (true);

drop policy if exists "posts_insert_approved" on public.posts;
create policy "posts_insert_approved" on public.posts
  for insert to authenticated
  with check (public.is_approved() and author_id = auth.uid());

drop policy if exists "posts_delete_owner_or_admin" on public.posts;
create policy "posts_delete_owner_or_admin" on public.posts
  for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());

revoke insert, update, delete on public.posts from anon;
revoke update on public.posts from authenticated;

-- ---------------------------------------------------------------------
-- 3. 첨부 파일 목록
-- ---------------------------------------------------------------------
create table if not exists public.post_files (
  id         bigint generated always as identity primary key,
  post_id    bigint not null references public.posts(id) on delete cascade,
  path       text not null unique,
  name       text not null check (char_length(name) between 1 and 200),
  size       bigint not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists post_files_post_id_idx on public.post_files (post_id);

alter table public.post_files enable row level security;

drop policy if exists "post_files_select_all" on public.post_files;
create policy "post_files_select_all" on public.post_files
  for select using (true);

drop policy if exists "post_files_insert_owner" on public.post_files;
create policy "post_files_insert_owner" on public.post_files
  for insert to authenticated
  with check (
    public.is_approved()
    and split_part(path, '/', 1) = auth.uid()::text
    and exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid())
  );

drop policy if exists "post_files_delete_owner_or_admin" on public.post_files;
create policy "post_files_delete_owner_or_admin" on public.post_files
  for delete to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid())
  );

revoke insert, update, delete on public.post_files from anon;
revoke update on public.post_files from authenticated;

-- ---------------------------------------------------------------------
-- 4. 파일 저장소 (board-files)
--    파일 하나 최대 20MB, 문서·사진·압축 파일만 올릴 수 있습니다.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'board-files', 'board-files', true, 20971520,
  array[
    'application/pdf',
    'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/heic',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/x-hwp', 'application/vnd.hancom.hwpx',
    'application/zip',
    'text/plain'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 파일 경로는 "회원ID/글번호/파일" 형식입니다.
drop policy if exists "board_files_select" on storage.objects;
create policy "board_files_select" on storage.objects
  for select using (bucket_id = 'board-files');

drop policy if exists "board_files_insert_approved" on storage.objects;
create policy "board_files_insert_approved" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'board-files'
    and public.is_approved()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "board_files_delete_owner_or_admin" on storage.objects;
create policy "board_files_delete_owner_or_admin" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'board-files'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- =====================================================================
-- (업데이트 1·2·3 내용 포함) 접근 허락 · 게시판 구분 · 총 관리자 · 교회 소식
-- =====================================================================
-- ---------------------------------------------------------------------
-- A. 접근 허락 (실제로 무엇을 할 수 있는지는 각 표의 RLS 정책이 다시 막습니다)
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

-- 회원 정보: 로그인한 사람만 (본인 것 / 관리자는 전체 — RLS가 제한)
grant select on public.profiles to authenticated;

-- 게시글·첨부 목록: 누구나 읽기, 로그인한 사람만 쓰기·지우기 (RLS가 승인 회원·관리자로 제한)
grant select on public.posts, public.post_files to anon, authenticated;
grant insert, delete on public.posts, public.post_files to authenticated;

-- 권한 확인 함수 (RLS 정책 안에서 쓰임)
grant execute on function public.is_admin(), public.is_approved() to anon, authenticated;
grant execute on function public.set_member_status(uuid, text), public.set_member_admin(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- B. 게시판 구분: members(회원 게시판) / resources(교회 자료실)
-- ---------------------------------------------------------------------
alter table public.posts add column if not exists board text not null default 'members';
do $$ begin
  alter table public.posts add constraint posts_board_check check (board in ('members', 'resources'));
exception when duplicate_object then null;
end $$;
create index if not exists posts_board_created_idx on public.posts (board, created_at desc);

-- 글쓰기 권한: 회원 게시판은 승인된 회원, 교회 자료실은 관리자만
drop policy if exists "posts_insert_approved" on public.posts;
create policy "posts_insert_approved" on public.posts
  for insert to authenticated
  with check (
    public.is_approved()
    and author_id = auth.uid()
    and (board = 'members' or (board = 'resources' and public.is_admin()))
  );

-- ---------------------------------------------------------------------
-- C. 총 관리자 등급
--    총 관리자: 교회 자료실에 글을 올리고 지울 수 있는 유일한 등급. 관리자 권한도 모두 가짐.
--              다른 회원을 총 관리자로 지정/해제할 수 있음.
--    관리자:   가입 승인·회원 게시판 관리. 총 관리자 계정과 자료실 글은 건드릴 수 없음.
-- ---------------------------------------------------------------------
alter table public.profiles add column if not exists is_owner boolean not null default false;

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_owner and status = 'approved' from public.profiles where id = auth.uid()), false)
$$;

-- 총 관리자는 관리자 권한도 가짐
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select (is_admin or is_owner) and status = 'approved' from public.profiles where id = auth.uid()), false)
$$;

-- 어떤 회원(또는 파일 폴더 주인)이 총 관리자인지
create or replace function public.is_owner_folder(folder text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id::text = folder and is_owner)
$$;

-- 관리자: 회원 승인 / 거절 / 승인 취소 (총 관리자 계정은 총 관리자만 바꿀 수 있음)
create or replace function public.set_member_status(member uuid, new_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception '관리자만 할 수 있습니다.';
  end if;
  if new_status not in ('pending', 'approved', 'rejected') then
    raise exception '잘못된 상태 값입니다.';
  end if;
  if member = auth.uid() then
    raise exception '본인의 상태는 바꿀 수 없습니다.';
  end if;
  if public.is_owner_folder(member::text) and not public.is_owner() then
    raise exception '총 관리자 계정은 총 관리자만 바꿀 수 있습니다.';
  end if;
  update public.profiles
     set status   = new_status,
         is_admin = case when new_status = 'approved' then is_admin else false end,
         is_owner = case when new_status = 'approved' then is_owner else false end
   where id = member;
end $$;

-- 관리자: 다른 회원을 관리자로 지정 / 해제 (총 관리자는 먼저 총 관리자에서 해제해야 함)
create or replace function public.set_member_admin(member uuid, make_admin boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception '관리자만 할 수 있습니다.';
  end if;
  if member = auth.uid() then
    raise exception '본인의 관리자 권한은 바꿀 수 없습니다.';
  end if;
  if public.is_owner_folder(member::text) then
    raise exception '총 관리자는 관리자 해제를 할 수 없습니다. 먼저 총 관리자에서 해제해 주세요.';
  end if;
  update public.profiles
     set is_admin = make_admin
   where id = member and (status = 'approved' or make_admin = false);
end $$;

-- 총 관리자: 다른 회원을 총 관리자로 지정 / 해제
create or replace function public.set_member_owner(member uuid, make_owner boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_owner() then
    raise exception '총 관리자만 할 수 있습니다.';
  end if;
  if member = auth.uid() then
    raise exception '본인의 총 관리자 권한은 바꿀 수 없습니다.';
  end if;
  update public.profiles
     set is_owner = make_owner,
         is_admin = case when make_owner then true else is_admin end
   where id = member and (status = 'approved' or make_owner = false);
end $$;

revoke execute on function public.set_member_owner(uuid, boolean) from public, anon;
grant execute on function public.is_owner(), public.is_owner_folder(text) to anon, authenticated;
grant execute on function public.set_member_status(uuid, text), public.set_member_admin(uuid, boolean),
                          public.set_member_owner(uuid, boolean) to authenticated;

-- 교회 자료실: 글쓰기는 총 관리자만
drop policy if exists "posts_insert_approved" on public.posts;
create policy "posts_insert_approved" on public.posts
  for insert to authenticated
  with check (
    public.is_approved()
    and author_id = auth.uid()
    and (board = 'members' or (board = 'resources' and public.is_owner()))
  );

-- 글 삭제: 회원 게시판은 쓴 사람·관리자, 교회 자료실은 총 관리자만
drop policy if exists "posts_delete_owner_or_admin" on public.posts;
create policy "posts_delete_owner_or_admin" on public.posts
  for delete to authenticated
  using (
    (board = 'members' and (author_id = auth.uid() or public.is_admin()))
    or (board = 'resources' and public.is_owner())
  );

drop policy if exists "post_files_delete_owner_or_admin" on public.post_files;
create policy "post_files_delete_owner_or_admin" on public.post_files
  for delete to authenticated
  using (exists (
    select 1 from public.posts p
     where p.id = post_id
       and ((p.board = 'members' and (p.author_id = auth.uid() or public.is_admin()))
            or (p.board = 'resources' and public.is_owner()))
  ));

-- 첨부 파일 삭제: 본인 파일, 총 관리자, 또는 관리자(단, 총 관리자가 올린 파일은 제외)
drop policy if exists "board_files_delete_owner_or_admin" on storage.objects;
create policy "board_files_delete_owner_or_admin" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'board-files'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_owner()
      or (public.is_admin() and not public.is_owner_folder((storage.foldername(name))[1]))
    )
  );

-- ---------------------------------------------------------------------
-- D. 교회 소식
--    게시판 종류에 news(교회 소식) 추가. 소식은 총 관리자만 올리고 지울 수 있음.
--    tag: 소식 구분 (예: 모집, 행사, 안내). 비워 둬도 됨.
-- ---------------------------------------------------------------------
alter table public.posts drop constraint if exists posts_board_check;
alter table public.posts add constraint posts_board_check check (board in ('members', 'resources', 'news'));
alter table public.posts add column if not exists tag text;
do $$ begin
  alter table public.posts add constraint posts_tag_check check (tag is null or char_length(tag) <= 10);
exception when duplicate_object then null;
end $$;

-- 글쓰기: 회원 게시판은 승인 회원, 교회 자료실·교회 소식은 총 관리자만
drop policy if exists "posts_insert_approved" on public.posts;
create policy "posts_insert_approved" on public.posts
  for insert to authenticated
  with check (
    public.is_approved()
    and author_id = auth.uid()
    and (board = 'members' or (board in ('resources', 'news') and public.is_owner()))
  );

-- 글 삭제: 회원 게시판은 쓴 사람·관리자, 교회 자료실·교회 소식은 총 관리자만
drop policy if exists "posts_delete_owner_or_admin" on public.posts;
create policy "posts_delete_owner_or_admin" on public.posts
  for delete to authenticated
  using (
    (board = 'members' and (author_id = auth.uid() or public.is_admin()))
    or (board in ('resources', 'news') and public.is_owner())
  );

drop policy if exists "post_files_delete_owner_or_admin" on public.post_files;
create policy "post_files_delete_owner_or_admin" on public.post_files
  for delete to authenticated
  using (exists (
    select 1 from public.posts p
     where p.id = post_id
       and ((p.board = 'members' and (p.author_id = auth.uid() or public.is_admin()))
            or (p.board in ('resources', 'news') and public.is_owner()))
  ));

-- =====================================================================
-- 5. 첫 총 관리자 지정 (홈페이지에서 회원가입을 먼저 한 뒤, 아래 한 줄만 따로 실행)
--    이메일을 본인 것으로 바꾸고, 앞의 -- 를 지운 뒤 실행하세요.
-- =====================================================================
-- update public.profiles set status = 'approved', is_admin = true, is_owner = true where email = 'owner@example.com';
