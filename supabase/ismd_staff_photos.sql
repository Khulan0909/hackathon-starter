-- =====================================================================
-- ISMD — Багш нарын зураг, дэлгэрэнгүй мэдээлэл
-- ismd_roles.sql-ийн ДАРАА Supabase → SQL Editor дээр бүтнээр нь Run хийнэ.
-- =====================================================================

alter table public.staff add column if not exists photo_url text;
alter table public.staff add column if not exists degree text;
alter table public.staff add column if not exists bio text;
alter table public.staff add column if not exists profile_id uuid
  references public.profiles(id) on delete set null;
create unique index if not exists staff_profile_uniq on public.staff (profile_id);

-- Багш өөрийн картаа (profile_id = өөрийнх) засна
drop policy if exists "staff self update" on public.staff;
create policy "staff self update" on public.staff for update to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- Багш зөвхөн зураг, зэрэг, танилцуулга, хичээл, имэйлээ өөрчилнө
create or replace function public.guard_staff_update()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if coalesce(public.my_role(), '') <> 'admin' then
    if new.full_name is distinct from old.full_name
       or new.position is distinct from old.position
       or new.is_leader is distinct from old.is_leader
       or new.sort is distinct from old.sort
       or new.profile_id is distinct from old.profile_id then
      raise exception 'Нэр, албан тушаал, эрэмбийг зөвхөн админ өөрчилнө';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists guard_staff_update on public.staff;
create trigger guard_staff_update before update on public.staff
  for each row execute function public.guard_staff_update();

-- Зургийн сан (Storage bucket) — нийтэд харагдана
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('staff-photos', 'staff-photos', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "staff photos admin" on storage.objects;
drop policy if exists "staff photos self insert" on storage.objects;
-- Админ бүх зургийг удирдана
create policy "staff photos admin" on storage.objects for all to authenticated
  using (bucket_id = 'staff-photos' and public.my_role() = 'admin')
  with check (bucket_id = 'staff-photos' and public.my_role() = 'admin');
-- Багш зөвхөн өөрийн хавтас (<user id>/...) руу upload хийнэ
create policy "staff photos self insert" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'staff-photos'
    and public.my_role() = 'teacher'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
