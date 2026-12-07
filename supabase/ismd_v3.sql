-- =====================================================================
-- ISMD v3 — хамтрагч байгууллагууд (лого), бүртгэлийн маягт, багшийн урилга,
--           infosys-ийн зар мэдээ
-- =====================================================================

-- 1. SQL Editor-оос оруулсан зарын зохиогчийн нэрийг хадгална
create or replace function public.set_author()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is not null then
    new.author_id := auth.uid();
    select coalesce(nullif(full_name, ''), email) into new.author_name
      from public.profiles where id = auth.uid();
  end if;
  return new;
end $$;

-- 2. Хамтрагч байгууллага: лого + жишээ байгууллагуудыг солих
alter table public.internship_orgs add column if not exists logo_url text;
delete from public.internship_orgs where name like 'Жишээ байгууллага%';

insert into public.internship_orgs (name, field, description, slots, contact)
select v.* from (values
  ('Хаан банк', 'Арилжааны банк', 'Монгол Улсын томоохон арилжааны банкуудын нэг. Салбарын өргөн сүлжээ, цахим банкны үйлчилгээтэй.', 3, null),
  ('Голомт банк', 'Арилжааны банк', 'Монгол Улсын томоохон арилжааны банкуудын нэг. Иргэн, байгууллагад банк, санхүүгийн үйлчилгээ үзүүлдэг.', 3, null),
  ('Худалдаа хөгжлийн банк (TDB)', 'Арилжааны банк', 'Монгол Улсын томоохон арилжааны банкуудын нэг. Байгууллага, иргэдэд банкны цогц үйлчилгээ үзүүлдэг.', 3, null),
  ('М банк', 'Дижитал банк', 'Салбаргүйгээр, гар утасны аппликейшнаар үйлчилдэг дижитал банк.', 2, null),
  ('Юнител', 'Харилцаа холбоо', 'Гар утас, интернэт, телевизийн үйлчилгээ үзүүлдэг харилцаа холбооны компани.', 2, null),
  ('Pocket', 'Финтек', 'Гар утасны аппликейшнаар санхүүгийн үйлчилгээ үзүүлдэг финтек компани.', 2, null)
) as v(name, field, description, slots, contact)
where not exists (select 1 from public.internship_orgs o where o.name = v.name);

-- 3. Дадлагын бүртгэлд нэр, оюутны код хадгална
alter table public.internship_applications add column if not exists full_name text;
alter table public.internship_applications add column if not exists student_code text;

-- 4. Багшийн эрхийн урилга (бүртгүүлэхэд эрх автоматаар олгогдоно)
create table if not exists public.role_invites (
  email text primary key,
  role text not null check (role in ('student','teacher','admin')),
  created_at timestamptz not null default now()
);
alter table public.role_invites enable row level security;

insert into public.role_invites (email, role) values ('chaminzul0@gmail.com', 'teacher')
on conflict (email) do update set role = excluded.role;

-- Аль хэдийн бүртгүүлсэн бол шууд багш болгоно
update public.profiles set role = 'teacher' where lower(email) = 'chaminzul0@gmail.com';

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, student_code, role)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    nullif(upper(trim(new.raw_user_meta_data->>'student_code')), ''),
    coalesce((select role from public.role_invites where lower(email) = lower(new.email)), 'student')
  )
  on conflict (id) do nothing;
  return new;
end $$;

-- 5. infosys.ufe.edu.mn-ийн зар мэдээ
insert into public.announcements (title, body, category_id, author_name, created_at, pinned)
select v.title, v.body, (select id from public.categories where scope = 'news' and name = v.cat), v.author, v.created::timestamptz, v.pinned
from (values
  ('Мэргэжлийн болон танилцах дадлагын нэмэлт бүртгэл',
   E'Мэргэжлийн дадлага болон танилцах дадлагын нэмэлт бүртгэлийн мэдээлэл гарлаа.\nДэлгэрэнгүйг infosys.ufe.edu.mn-ээс үзнэ үү.',
   'Дадлага', 'Бакалаврын сургалтын алба', '2026-11-25 16:14+08', true),
  ('2026–2027 оны өвлийн сургалтаар зарлагдах хичээлүүд',
   E'2026–2027 оны хичээлийн жилийн өвлийн сургалтаар зарлагдах хичээлийн жагсаалт гарлаа.\nДэлгэрэнгүйг infosys.ufe.edu.mn-ээс үзнэ үү.',
   'Сургалт', 'Бакалаврын сургалтын алба', '2026-12-07 11:21+08', false),
  ('Намрын улирлын эцсийн шалгалтын хуваарийн төсөл (шинэчилсэн)',
   E'2026–2027 оны хичээлийн жилийн намрын улирлын эцсийн шалгалтын хуваарийн шинэчилсэн төсөл гарлаа.\nДэлгэрэнгүйг infosys.ufe.edu.mn-ээс үзнэ үү.',
   'Сургалт', 'Бакалаврын сургалтын алба', '2026-12-02 13:25+08', false),
  ('Сургалтын төлбөрийн тодорхойлолтыг цахимаар авах боломжтой боллоо',
   E'2026 оны 12-р сарын 1-нээс эхлэн сургалтын төлбөрийн тодорхойлолтыг Инфосистемээс монгол, англи хэлээр PDF хэлбэрээр татаж авах боломжтой. Сургууль дээр биечлэн ирэх шаардлагагүй.',
   'Бусад', 'Эдийн засаг, санхүүгийн алба', '2026-11-30 17:03+08', false),
  ('"Хаягдлаас боломж руу – Ногоон шийдэл" кейс уралдааны шилдэг шийдэл тодорлоо',
   E'Их, дээд сургуулийн оюутнуудын дунд зохион байгуулсан кейс уралдааны финалын шат 2026.11.30-нд болж, шилдэг шийдэл тодорлоо.',
   'Тэмцээн, уралдаан', 'Суурь шинжлэх ухааны тэнхим', '2026-12-02 09:11+08', false),
  ('MJER сэтгүүлд судалгааны өгүүлэл хүлээн авч байна',
   E'СЭЗИС-ийн эрхлэн гаргадаг Mongolian Journal of Economic Review (MJER) сэтгүүлийн Vol. 31, No. 20 (2027) дугаарт судалгааны өгүүлэл хүлээн авч байна.',
   'Эрдэм шинжилгээ', 'Ахисан түвшний сургууль', '2026-12-02 09:11+08', false)
) as v(title, body, cat, author, created, pinned)
where not exists (select 1 from public.announcements a where a.title = v.title);

select (select count(*) from public.internship_orgs) as orgs,
       (select count(*) from public.announcements) as news,
       (select role from public.profiles where lower(email) = 'chaminzul0@gmail.com') as chaminzul_role;
