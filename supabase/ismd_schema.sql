-- =====================================================================
-- ISMD тэнхимийн сайт — Supabase schema
-- Supabase → SQL Editor дээр БҮТНЭЭР нь нэг удаа ажиллуулна.
-- =====================================================================

-- 1. Хүснэгтүүд ---------------------------------------------------------

create table if not exists public.staff (
  id bigint generated always as identity primary key,
  full_name text not null,
  position text not null default 'Багш',
  is_leader boolean not null default false,
  courses text,
  email text,
  sort int not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists public.internship_orgs (
  id bigint generated always as identity primary key,
  name text not null,
  field text,
  description text,
  slots int not null default 1,
  contact text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.internship_applications (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  student_name text not null,
  student_code text not null,
  email text not null,
  phone text,
  course_year int,
  org_id bigint references public.internship_orgs(id) on delete set null,
  motivation text,
  status text not null default 'pending'
    check (status in ('pending','approved','in_progress','report_submitted','completed','rejected')),
  report_url text,
  admin_comment text,
  score int check (score between 0 and 100)
);

-- Нэг оюутны код нэг л удаа бүртгүүлнэ (том/жижиг үсэг ялгахгүй)
create unique index if not exists internship_applications_code_uniq
  on public.internship_applications (upper(student_code));

-- 2. Эрх (GRANT) — үүнгүйгээр "permission denied" алдаа гарна ---------

grant usage on schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

grant select on public.staff, public.internship_orgs to anon;
grant insert on public.internship_applications to anon;
grant select, insert, update, delete
  on public.staff, public.internship_orgs, public.internship_applications
  to authenticated;

-- 3. Row Level Security ---------------------------------------------------

alter table public.staff enable row level security;
alter table public.internship_orgs enable row level security;
alter table public.internship_applications enable row level security;

drop policy if exists "staff read" on public.staff;
drop policy if exists "staff admin" on public.staff;
create policy "staff read"  on public.staff for select using (true);
create policy "staff admin" on public.staff for all to authenticated using (true) with check (true);

drop policy if exists "orgs read" on public.internship_orgs;
drop policy if exists "orgs admin" on public.internship_orgs;
create policy "orgs read"  on public.internship_orgs for select using (true);
create policy "orgs admin" on public.internship_orgs for all to authenticated using (true) with check (true);

-- Оюутан (нэвтрээгүй) зөвхөн шинэ өргөдөл илгээж чадна, бусдынхыг харж чадахгүй
drop policy if exists "apps student insert" on public.internship_applications;
drop policy if exists "apps admin" on public.internship_applications;
create policy "apps student insert" on public.internship_applications
  for insert to anon
  with check (status = 'pending' and report_url is null and score is null and admin_comment is null);
create policy "apps admin" on public.internship_applications
  for all to authenticated using (true) with check (true);

-- 4. Оюутан өөрийн явцыг код + имэйлээр шалгах функц ---------------------

create or replace function public.get_my_application(p_code text, p_email text)
returns table (
  student_name text, status text, org_name text, report_url text,
  admin_comment text, score int, created_at timestamptz
)
language sql security definer set search_path = public
as $$
  select a.student_name, a.status, o.name, a.report_url,
         a.admin_comment, a.score, a.created_at
  from internship_applications a
  left join internship_orgs o on o.id = a.org_id
  where upper(a.student_code) = upper(trim(p_code))
    and lower(a.email) = lower(trim(p_email));
$$;

create or replace function public.submit_report(p_code text, p_email text, p_url text)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare n int;
begin
  if p_url is null or p_url !~* '^https?://' then
    return false;
  end if;
  update internship_applications
     set report_url = p_url, status = 'report_submitted'
   where upper(student_code) = upper(trim(p_code))
     and lower(email) = lower(trim(p_email))
     and status in ('approved','in_progress','report_submitted');
  get diagnostics n = row_count;
  return n > 0;
end $$;

grant execute on function public.get_my_application(text, text) to anon, authenticated;
grant execute on function public.submit_report(text, text, text) to anon, authenticated;

-- 5. Эхний өгөгдөл ----------------------------------------------------------
-- Эх сурвалж: ufe.edu.mn (2022.10.10-ны мэдээ), online.ufe.edu.mn (МСМ тэнхимийн хичээлүүд).
-- Албан тушаал өөрчлөгдсөн байж болзошгүй тул Админ хэсгээс шинэчилнэ үү.

insert into public.staff (full_name, position, is_leader, courses, sort)
select * from (values
  ('Н.Саранчимэг', 'Тэнхимийн эрхлэгч', true,  'ISM431 Мэдээллийн системийн стратеги, ISM435 Мэдээллийн системийн аудит', 1),
  ('Л.Эрдэнэсайхан', 'Ахлах багш', false, 'SWM231 Мобайл програмчлал, CGR321 Хүн ба компьютерын харилцаа', 10),
  ('Ц.Гүндэгмаа', 'Багш', false, 'DWM431 Өгөгдөл агуулах ба өгөгдөл олборлолт, ISA333 Системийн объект хандалтат зохиомж, DBD221 Их өгөгдлийн үндэс', 20),
  ('Г.Эрдэнэцэцэг', 'Багш', false, 'FTC321 Финтек, ISM431 Мэдээллийн системийн стратеги', 20),
  ('Ш.Ганболд', 'Багш', false, 'DBM432 Өгөгдөл дүрслэл', 20),
  ('М.Норжинсүрэн', 'Багш', false, 'AIF321 Хиймэл оюун ухааны үндэс', 20),
  ('Д.Хулан', 'Багш', false, 'DSA221 Өгөгдлийн бүтэц', 20),
  ('Н.Хөгжилт', 'Багш', false, 'DBP221 Өгөгдлийн шинжилгээний үндэс / Python', 20),
  ('А.Ууганбаяр', 'Багш', false, 'EXC321 Ахисан түвшний Excel', 20),
  ('Б.Эрдэнэцогт', 'Багш', false, 'CGR221 График дизайн', 20),
  ('Б.Гэрээдэй', 'Багш', false, 'WEB231 Вэб дизайн', 20),
  ('С.Болдмаа', 'Багш', false, 'WEB231 Вэб дизайн', 20),
  ('Б.Бат-Оргил', 'Багш', false, null, 30),
  ('Д.Оюун', 'Багш', false, null, 30),
  ('Ж.Аззаяа', 'Багш', false, null, 30)
) as v(full_name, position, is_leader, courses, sort)
where not exists (select 1 from public.staff);

-- Жишээ байгууллагууд — жинхэнэ байгууллагуудаар Админ хэсгээс солино уу
insert into public.internship_orgs (name, field, description, slots, contact)
select * from (values
  ('Жишээ байгууллага A', 'Банк, санхүү', 'МТ-ийн хэлтэс: дотоод систем, өгөгдлийн сантай танилцах', 3, 'hr@example.mn'),
  ('Жишээ байгууллага B', 'Програм хангамж', 'Вэб, мобайл хөгжүүлэлтийн багийн ажилтай танилцах', 4, 'intern@example.mn'),
  ('Жишээ байгууллага C', 'Төрийн байгууллага', 'Цахим үйлчилгээ, мэдээллийн системийн ашиглалт', 2, 'info@example.mn')
) as v(name, field, description, slots, contact)
where not exists (select 1 from public.internship_orgs);
