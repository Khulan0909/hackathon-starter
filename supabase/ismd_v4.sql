-- ISMD v4 — багшийн профайл, хамтрагчийн лого, санал зөвлөмжийн жишээ

-- 1. Багш өөрийн нэр, зураг, зэрэг, имэйл, өрөө, хичээл, танилцуулгаа засна
create or replace function public.guard_staff_update()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if coalesce(public.my_role(), '') <> 'admin' then
    if new.position is distinct from old.position
       or new.is_leader is distinct from old.is_leader
       or new.sort is distinct from old.sort
       or new.profile_id is distinct from old.profile_id then
      raise exception 'Албан тушаал, эрэмбийг зөвхөн админ өөрчилнө';
    end if;
  end if;
  return new;
end $$;

-- Картгүй багш өөрийн картыг үүсгэнэ
drop policy if exists "staff self insert" on public.staff;
create policy "staff self insert" on public.staff for insert to authenticated
  with check (profile_id = auth.uid() and public.my_role() = 'teacher' and is_leader = false);

-- Имэйл таарч буй картыг багшийн бүртгэлтэй холбоно
create or replace function public.claim_staff_card()
returns void language plpgsql security definer set search_path = public
as $$
declare v_email text;
begin
  if public.my_role() <> 'teacher' then return; end if;
  if exists (select 1 from public.staff where profile_id = auth.uid()) then return; end if;
  select email into v_email from public.profiles where id = auth.uid();
  update public.staff set profile_id = auth.uid()
   where id = (select id from public.staff
                where profile_id is null and lower(email) = lower(v_email) limit 1);
end $$;
grant execute on function public.claim_staff_card() to authenticated;

-- 2. Хамтрагч байгууллагын лого
update public.internship_orgs o set logo_url = v.url
from (values
  ('Хаан банк', '/partners/khanbank.png'),
  ('Голомт банк', '/partners/golomt.png'),
  ('Худалдаа хөгжлийн банк (TDB)', '/partners/tdb.png'),
  ('М банк', '/partners/mbank.png'),
  ('Юнител', '/partners/unitel.png'),
  ('Pocket', '/partners/pocket.png')
) as v(name, url)
where o.name = v.name;

-- 3. Санал зөвлөмжийн жишээ нийтлэлүүд (жишээ гэдгийг зохиогчийн нэрээр тэмдэглэв)
insert into public.experiences (title, body, topic, is_alumni, author_name, created_at)
select v.* from (values
  ('Дадлагын тайлангаа эрт эхлүүлээрэй',
   E'Дадлагын эхний өдрөөс өдөр тутмын тэмдэглэлээ хөтөлбөл тайлан бичих үед маш их цаг хэмнэнэ. Хийсэн ажил, сурсан зүйлээ товч бичээд, дэлгэцийн зураг хадгалж байгаарай.',
   'Дадлага', false, 'Жишээ нийтлэл', now() - interval '3 days'),
  ('Багийн төсөл дээр Git ашиглах',
   E'Багаар төсөл хийхдээ эхнээсээ GitHub repo үүсгэж, хүн бүр өөрийн branch дээр ажиллаад pull request-ээр нэгтгэвэл кодын зөрчил бага гардаг.',
   'Хичээл, сургалт', false, 'Жишээ нийтлэл', now() - interval '2 days'),
  ('Анхны ажлын ярилцлагад бэлдэх',
   E'Хийсэн төслүүдээ портфолио болгон цэгцэлж, тус бүр дээр ямар асуудал шийдсэнээ 2-3 өгүүлбэрээр тайлбарлаж сурвал ярилцлага дээр их тус болдог.',
   'Ажлын байр', true, 'Жишээ нийтлэл', now() - interval '1 day')
) as v(title, body, topic, is_alumni, author_name, created_at)
where not exists (select 1 from public.experiences e where e.title = v.title);

select (select count(*) from public.internship_orgs where logo_url is not null) as logos,
       (select count(*) from public.experiences) as experiences;
