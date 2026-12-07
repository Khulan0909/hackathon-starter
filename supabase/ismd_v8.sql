-- ISMD v8: мэргэжлийн дадлагын тайлантай хамт CV, LinkedIn, байгууллагын удирдагчийн мэдээлэл илгээнэ

alter table public.internship_applications
  add column if not exists cv_url text,
  add column if not exists linkedin_url text,
  add column if not exists supervisor_name text,
  add column if not exists supervisor_position text,
  add column if not exists supervisor_email text;

-- Тайлан + нэмэлт мэдээллийг нэг дор илгээх (бүртгэл хаагдсаны дараа)
create or replace function public.submit_report(
  p_kind text,
  p_url text,
  p_cv text,
  p_linkedin text,
  p_sup_name text,
  p_sup_position text,
  p_sup_email text
)
returns boolean language plpgsql security definer set search_path = public
as $$
declare n int;
begin
  if p_url is null or p_url !~* '^https?://' then return false; end if;
  if p_cv is null or p_cv !~* '^https?://' then return false; end if;
  if p_linkedin is null or p_linkedin !~* '^https?://([a-z]+\.)?linkedin\.com/' then return false; end if;
  if coalesce(trim(p_sup_name), '') = '' or coalesce(trim(p_sup_position), '') = '' then return false; end if;
  if p_sup_email is null or p_sup_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return false; end if;
  if p_kind <> 'professional' or public.current_period(p_kind) is not null then return false; end if;

  update public.internship_applications
     set report_url = p_url,
         cv_url = p_cv,
         linkedin_url = p_linkedin,
         supervisor_name = trim(p_sup_name),
         supervisor_position = trim(p_sup_position),
         supervisor_email = lower(trim(p_sup_email))
   where student_id = auth.uid() and kind = p_kind;
  get diagnostics n = row_count;
  return n > 0;
end $$;
grant execute on function public.submit_report(text, text, text, text, text, text, text) to authenticated;

notify pgrst, 'reload schema';
