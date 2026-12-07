-- =====================================================================
-- ISMD — ЭРХИЙН СИСТЕМ (Оюутан / Багш / Админ)
-- ismd_schema.sql-ийн ДАРАА Supabase → SQL Editor дээр бүтнээр нь Run хийнэ.
-- АНХААР: Хуучин internship_applications хүснэгтийг (туршилтын өгөгдлийн хамт) устгаж шинээр үүсгэнэ.
-- =====================================================================

-- 1. Хэрэглэгчийн профайл ба эрх ---------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  student_code text,
  role text not null default 'student' check (role in ('student','teacher','admin')),
  created_at timestamptz not null default now()
);

-- Шинэ хэрэглэгч бүртгүүлэхэд профайл автоматаар үүснэ (эрх нь анхдагчаар 'student')
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, student_code)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    nullif(upper(trim(new.raw_user_meta_data->>'student_code')), '')
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Өмнө нь үүссэн хэрэглэгчдэд профайл үүсгэх
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;

-- Одоогийн хэрэглэгчийн эрхийг буцаана (RLS-д ашиглана)
create or replace function public.my_role()
returns text language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

grant execute on function public.my_role() to authenticated;
grant select, update on public.profiles to authenticated;

alter table public.profiles enable row level security;
drop policy if exists "profiles read" on public.profiles;
drop policy if exists "profiles admin update" on public.profiles;
-- Өөрийнхөө, багш/админы профайлыг хүн бүр; бүх профайлыг багш, админ харна
create policy "profiles read" on public.profiles for select to authenticated
  using (id = auth.uid() or role in ('teacher','admin') or public.my_role() in ('teacher','admin'));
-- Эрх өөрчлөхийг зөвхөн админ
create policy "profiles admin update" on public.profiles for update to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

-- 2. Байгууллага, багш нарын жагсаалт — засварыг зөвхөн админ ----------

drop policy if exists "orgs read" on public.internship_orgs;
drop policy if exists "orgs admin" on public.internship_orgs;
revoke select on public.internship_orgs from anon;  -- дадлагын мэдээлэл зөвхөн нэвтэрсэн хүнд
create policy "orgs read" on public.internship_orgs for select to authenticated using (true);
create policy "orgs admin" on public.internship_orgs for all to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

drop policy if exists "staff admin" on public.staff;
create policy "staff admin" on public.staff for all to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

-- 3. Дадлагын өргөдөл (шинэ бүтэц) ---------------------------------------

drop function if exists public.get_my_application(text, text);
drop function if exists public.submit_report(text, text, text);
drop table if exists public.internship_applications cascade;

create table public.internship_applications (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  student_id uuid not null unique references public.profiles(id) on delete cascade,
  phone text,
  course_year int,
  org_id bigint references public.internship_orgs(id) on delete set null,
  teacher_id uuid references public.profiles(id) on delete set null,
  motivation text,
  status text not null default 'pending'
    check (status in ('pending','approved','in_progress','report_submitted','completed','rejected')),
  report_url text,
  teacher_comment text,
  score int check (score between 0 and 100)
);

grant select, insert, update, delete on public.internship_applications to authenticated;
grant usage, select on all sequences in schema public to authenticated;

alter table public.internship_applications enable row level security;

-- Оюутан өөрийнхөө, багш өөрт хуваарилагдсан, админ бүгдийг харна
create policy "apps read" on public.internship_applications for select to authenticated
  using (student_id = auth.uid() or teacher_id = auth.uid() or public.my_role() = 'admin');

-- Зөвхөн оюутан өөрийнхөө нэр дээр нэг өргөдөл илгээнэ
create policy "apps student insert" on public.internship_applications for insert to authenticated
  with check (
    student_id = auth.uid() and public.my_role() = 'student'
    and status = 'pending' and teacher_id is null
    and report_url is null and score is null and teacher_comment is null
  );

-- Админ бүгдийг, багш өөрийн оюутныг засна
create policy "apps update" on public.internship_applications for update to authenticated
  using (public.my_role() = 'admin' or (public.my_role() = 'teacher' and teacher_id = auth.uid()))
  with check (public.my_role() = 'admin' or (public.my_role() = 'teacher' and teacher_id = auth.uid()));

create policy "apps admin delete" on public.internship_applications for delete to authenticated
  using (public.my_role() = 'admin');

-- Багш зөвхөн төлөв, оноо, сэтгэгдэл өөрчилж чадна
create or replace function public.guard_application_update()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if public.my_role() = 'teacher' then
    if new.student_id is distinct from old.student_id
       or new.org_id is distinct from old.org_id
       or new.teacher_id is distinct from old.teacher_id
       or new.report_url is distinct from old.report_url
       or new.motivation is distinct from old.motivation then
      raise exception 'Багш зөвхөн төлөв, оноо, сэтгэгдэл өөрчилнө';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists guard_application_update on public.internship_applications;
create trigger guard_application_update
  before update on public.internship_applications
  for each row execute function public.guard_application_update();

-- Оюутан тайлангийн линкээ илгээх функц
create or replace function public.submit_report(p_url text)
returns boolean language plpgsql security definer set search_path = public
as $$
declare n int;
begin
  if p_url is null or p_url !~* '^https?://' then
    return false;
  end if;
  update internship_applications
     set report_url = p_url, status = 'report_submitted'
   where student_id = auth.uid()
     and status in ('approved','in_progress','report_submitted');
  get diagnostics n = row_count;
  return n > 0;
end $$;

grant execute on function public.submit_report(text) to authenticated;

-- 4. АДМИН ТОМИЛОХ -----------------------------------------------------------
-- Сайт дээр өөрөө бүртгүүлсний дараа доорх мөрөнд имэйлээ бичээд ТУСАД НЬ ажиллуулна:
-- update public.profiles set role = 'admin' where email = 'таны_имэйл@gmail.com';
