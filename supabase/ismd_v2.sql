-- =====================================================================
-- ISMD v2 — Ангилал, Зар мэдээ, Оюутны бүтээл (портфолио), Санал зөвлөмж,
--           Дадлагын бүртгэл зарлах (хугацаа + удирдамж)
-- Өмнөх бүх файлын ДАРАА Supabase → SQL Editor дээр бүтнээр нь Run хийнэ.
-- =====================================================================

-- my_role()-г нэвтрээгүй зочин ч дуудаж болно (null буцаана)
grant execute on function public.my_role() to anon;

-- Зохиогчийн id, нэрийг автоматаар бөглөнө
create or replace function public.set_author()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  new.author_id := auth.uid();
  select coalesce(nullif(full_name, ''), email) into new.author_name
    from public.profiles where id = auth.uid();
  return new;
end $$;

-- 1. АНГИЛАЛ (зар мэдээ / бүтээл) ------------------------------------------

create table if not exists public.categories (
  id bigint generated always as identity primary key,
  name text not null,
  scope text not null default 'news' check (scope in ('news','work')),
  color text not null default 'blue' check (color in ('blue','green','amber','violet','red')),
  sort int not null default 100,
  created_at timestamptz not null default now(),
  unique (scope, name)
);
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
alter table public.categories enable row level security;
drop policy if exists "cat read" on public.categories;
drop policy if exists "cat admin" on public.categories;
create policy "cat read" on public.categories for select using (true);
create policy "cat admin" on public.categories for all to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

insert into public.categories (name, scope, color, sort) values
  ('Сургалт', 'news', 'blue', 1),
  ('Дадлага', 'news', 'green', 2),
  ('Тэмцээн, уралдаан', 'news', 'amber', 3),
  ('Эрдэм шинжилгээ', 'news', 'violet', 4),
  ('Бусад', 'news', 'blue', 9),
  ('Вэб систем', 'work', 'blue', 1),
  ('Мобайл апп', 'work', 'green', 2),
  ('Өгөгдлийн шинжилгээ', 'work', 'violet', 3),
  ('Хиймэл оюун', 'work', 'amber', 4),
  ('Дизайн', 'work', 'red', 5),
  ('Судалгаа', 'work', 'blue', 6),
  ('Бусад', 'work', 'blue', 9)
on conflict (scope, name) do nothing;

-- 2. ЗАР МЭДЭЭ — багш, админ оруулна; нэвтэрсэн хүн бүр уншина ----------

create table if not exists public.announcements (
  id bigint generated always as identity primary key,
  title text not null,
  body text not null,
  category_id bigint references public.categories(id) on delete set null,
  pinned boolean not null default false,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text,
  created_at timestamptz not null default now()
);
drop trigger if exists set_author on public.announcements;
create trigger set_author before insert on public.announcements
  for each row execute function public.set_author();
grant select, insert, update, delete on public.announcements to authenticated;
alter table public.announcements enable row level security;
drop policy if exists "news read" on public.announcements;
drop policy if exists "news insert" on public.announcements;
drop policy if exists "news edit" on public.announcements;
drop policy if exists "news delete" on public.announcements;
create policy "news read" on public.announcements for select to authenticated using (true);
create policy "news insert" on public.announcements for insert to authenticated
  with check (public.my_role() in ('teacher','admin'));
create policy "news edit" on public.announcements for update to authenticated
  using (author_id = auth.uid() or public.my_role() = 'admin')
  with check (author_id = auth.uid() or public.my_role() = 'admin');
create policy "news delete" on public.announcements for delete to authenticated
  using (author_id = auth.uid() or public.my_role() = 'admin');

-- 3. ОЮУТНЫ БҮТЭЭЛ / ПОРТФОЛИО ------------------------------------------

create table if not exists public.works (
  id bigint generated always as identity primary key,
  author_id uuid references public.profiles(id) on delete cascade,
  author_name text,
  title text not null,
  description text,
  folder text not null default 'Ерөнхий',
  course_code text,
  semester text,
  category_id bigint references public.categories(id) on delete set null,
  link_url text,
  file_url text,
  cover_url text,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);
drop trigger if exists set_author on public.works;
create trigger set_author before insert on public.works
  for each row execute function public.set_author();
grant select on public.works to anon, authenticated;
grant insert, update, delete on public.works to authenticated;
alter table public.works enable row level security;
drop policy if exists "works read" on public.works;
drop policy if exists "works insert" on public.works;
drop policy if exists "works update" on public.works;
drop policy if exists "works delete" on public.works;
-- Нийтэд нээлттэй бүтээлийг хүн бүр (зочин ч) харна; хувийн бүтээлийг зөвхөн эзэн нь
create policy "works read" on public.works for select
  using (is_public or author_id = auth.uid() or public.my_role() = 'admin');
create policy "works insert" on public.works for insert to authenticated
  with check (public.my_role() = 'student');
create policy "works update" on public.works for update to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy "works delete" on public.works for delete to authenticated
  using (author_id = auth.uid() or public.my_role() = 'admin');

-- Бүтээлийн файл, зураг хадгалах сан (оюутан бүр өөрийн хавтас руу)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('works', 'works', true, 10485760, array[
  'image/jpeg','image/png','image/webp','application/pdf','application/zip','application/x-zip-compressed',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
])
on conflict (id) do nothing;

drop policy if exists "works files insert" on storage.objects;
drop policy if exists "works files delete" on storage.objects;
create policy "works files insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'works' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "works files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'works' and ((storage.foldername(name))[1] = auth.uid()::text or public.my_role() = 'admin'));

-- 4. САНАЛ ЗӨВЛӨМЖ / ТУРШЛАГА ХУВААЛЦАХ ----------------------------------

create table if not exists public.experiences (
  id bigint generated always as identity primary key,
  author_id uuid references public.profiles(id) on delete cascade,
  author_name text,
  title text not null,
  body text not null,
  topic text,
  is_alumni boolean not null default false,
  created_at timestamptz not null default now()
);
drop trigger if exists set_author on public.experiences;
create trigger set_author before insert on public.experiences
  for each row execute function public.set_author();
grant select, insert, update, delete on public.experiences to authenticated;
alter table public.experiences enable row level security;
drop policy if exists "exp read" on public.experiences;
drop policy if exists "exp insert" on public.experiences;
drop policy if exists "exp update" on public.experiences;
drop policy if exists "exp delete" on public.experiences;
create policy "exp read" on public.experiences for select to authenticated using (true);
create policy "exp insert" on public.experiences for insert to authenticated
  with check (public.my_role() = 'student');
create policy "exp update" on public.experiences for update to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy "exp delete" on public.experiences for delete to authenticated
  using (author_id = auth.uid() or public.my_role() = 'admin');

-- 5. ДАДЛАГЫН БҮРТГЭЛ ЗАРЛАХ (хугацаа + удирдамж) ------------------------

create table if not exists public.internship_periods (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('intro','professional')),
  title text not null,
  starts_on date not null,
  ends_on date not null,
  guideline text,
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.internship_periods to authenticated;
alter table public.internship_periods enable row level security;
drop policy if exists "periods read" on public.internship_periods;
drop policy if exists "periods admin" on public.internship_periods;
create policy "periods read" on public.internship_periods for select to authenticated using (true);
create policy "periods admin" on public.internship_periods for all to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

-- Одоо нээлттэй байгаа бүртгэл
create or replace function public.current_period(p_kind text)
returns bigint language sql stable security definer set search_path = public
as $$
  select id from public.internship_periods
   where kind = p_kind and is_open and current_date between starts_on and ends_on
   order by starts_on desc limit 1
$$;
grant execute on function public.current_period(text) to authenticated;

alter table public.internship_applications
  add column if not exists period_id bigint references public.internship_periods(id) on delete set null;

create or replace function public.set_application_period()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.period_id is null then
    new.period_id := public.current_period(new.kind);
  end if;
  return new;
end $$;
drop trigger if exists set_application_period on public.internship_applications;
create trigger set_application_period before insert on public.internship_applications
  for each row execute function public.set_application_period();

-- Оюутан зөвхөн бүртгэл нээлттэй үед өргөдөл илгээнэ
drop policy if exists "apps student insert" on public.internship_applications;
create policy "apps student insert" on public.internship_applications for insert to authenticated
  with check (
    student_id = auth.uid() and public.my_role() = 'student'
    and public.current_period(kind) is not null
    and status = 'pending' and teacher_id is null
    and report_url is null and score is null and teacher_comment is null
  );

-- Жишээ бүртгэлийн зар (Админ хэсгээс засна)
insert into public.internship_periods (kind, title, starts_on, ends_on, guideline)
select * from (values
  ('intro', '2026-2027 оны хаврын улирлын танилцах дадлага', current_date, current_date + 30,
   E'1. Бүртгэлийн хугацаанд сайтаар өргөдлөө илгээнэ.\n2. Тэнхим байгууллага, удирдагч багшийг хуваарилна.\n3. Дадлагын хугацаанд байгууллагын үйл ажиллагаа, мэдээллийн системтэй танилцана.\n4. Дадлагын тайлангаа линкээр илгээнэ.\n5. Удирдагч багш тайланг үнэлнэ.'),
  ('professional', '2026-2027 оны хаврын улирлын мэргэжлийн дадлага', current_date, current_date + 30,
   E'1. Бүртгэлийн хугацаанд сайтаар өргөдлөө илгээнэ.\n2. Тэнхим байгууллага, удирдагч багшийг хуваарилна.\n3. Байгууллагын бодит ажил, төсөлд оролцож өдөр тутмын тэмдэглэл хөтөлнө.\n4. Дадлагын тайлан, гүйцэтгэсэн ажлынхаа материалыг линкээр илгээнэ.\n5. Удирдагч багш тайланг үнэлнэ.')
) as v(kind, title, starts_on, ends_on, guideline)
where not exists (select 1 from public.internship_periods);
