-- =====================================================================
-- ISMD — Дадлагын 2 төрөл: Танилцах (intro) / Мэргэжлийн (professional)
-- ismd_roles.sql-ийн ДАРАА Supabase → SQL Editor дээр бүтнээр нь Run хийнэ.
-- Одоо байгаа өргөдлүүд "Танилцах дадлага" болж үлдэнэ.
-- =====================================================================

alter table public.internship_applications
  add column if not exists kind text not null default 'intro'
  check (kind in ('intro','professional'));

-- Нэг оюутан төрөл бүрт нэг өргөдөл (өмнө нь нийтдээ нэг байсан)
alter table public.internship_applications
  drop constraint if exists internship_applications_student_id_key;
create unique index if not exists internship_applications_student_kind_uniq
  on public.internship_applications (student_id, kind);

-- Багш дадлагын төрлийг өөрчилж болохгүй
create or replace function public.guard_application_update()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if public.my_role() = 'teacher' then
    if new.student_id is distinct from old.student_id
       or new.kind is distinct from old.kind
       or new.org_id is distinct from old.org_id
       or new.teacher_id is distinct from old.teacher_id
       or new.report_url is distinct from old.report_url
       or new.motivation is distinct from old.motivation then
      raise exception 'Багш зөвхөн төлөв, оноо, сэтгэгдэл өөрчилнө';
    end if;
  end if;
  return new;
end $$;

-- Тайлан илгээх функц — дадлагын төрөлтэй болсон
drop function if exists public.submit_report(text);
create or replace function public.submit_report(p_kind text, p_url text)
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
     and kind = p_kind
     and status in ('approved','in_progress','report_submitted');
  get diagnostics n = row_count;
  return n > 0;
end $$;

grant execute on function public.submit_report(text, text) to authenticated;
