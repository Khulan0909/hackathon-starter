-- ISMD v5 — хялбаршуулсан дадлагын урсгал: бүртгүүлмэгц бүртгэгдэнэ, багш зөвхөн дүн оруулна

-- Багш бүх бүртгэлийг харна
drop policy if exists "apps read" on public.internship_applications;
create policy "apps read" on public.internship_applications for select to authenticated
  using (student_id = auth.uid() or public.my_role() in ('teacher','admin'));

-- Багш дүн оруулна, админ бүгдийг засна
drop policy if exists "apps update" on public.internship_applications;
create policy "apps update" on public.internship_applications for update to authenticated
  using (public.my_role() in ('teacher','admin'))
  with check (public.my_role() in ('teacher','admin'));

-- Багш зөвхөн дүн, сэтгэгдэл өөрчилнө; дүн оруулсан багшийг автоматаар тэмдэглэнэ
create or replace function public.guard_application_update()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if public.my_role() = 'teacher' then
    if new.student_id is distinct from old.student_id
       or new.kind is distinct from old.kind
       or new.org_id is distinct from old.org_id
       or new.full_name is distinct from old.full_name
       or new.student_code is distinct from old.student_code
       or new.phone is distinct from old.phone
       or new.course_year is distinct from old.course_year
       or new.status is distinct from old.status
       or new.report_url is distinct from old.report_url then
      raise exception 'Багш зөвхөн дүн оруулна';
    end if;
    new.teacher_id := auth.uid();
  end if;
  return new;
end $$;
