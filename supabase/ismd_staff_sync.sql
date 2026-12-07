-- =====================================================================
-- ISMD — Багш нарын жагсаалтыг infosys.ufe.edu.mn/teacher (МСМ тэнхим, 2026.12.07)-ийн
-- албан ёсны мэдээллээр шинэчлэх. ismd_staff_photos.sql-ийн ДАРАА Run хийнэ.
-- =====================================================================

alter table public.staff add column if not exists room text;

-- Багш өөрөө өрөөгөө засах боломжтой (guard_staff_update-д хамаарахгүй талбар)

-- Өмнөх жишээ жагсаалтаас аккаунтад холбоогүй, зураггүй мөрүүдийг устгана
delete from public.staff where profile_id is null and photo_url is null;

insert into public.staff (full_name, position, is_leader, email, room, courses, sort)
select v.* from (values
  ('Н.Саранчимэг',   'Тэнхимийн эрхлэгч', true,  'saranchimeg.n@ufe.edu.mn',   'B702',  'ISM431 Мэдээллийн системийн стратеги, ISM435 Мэдээллийн системийн аудит', 1),
  ('Д.Анхтуяа',      'Дэд профессор',     false, 'ankhtuya.d@ufe.edu.mn',      '102',   null, 10),
  ('Г.Эрдэнэцэцэг',  'Ахлах багш',        false, 'erdenetsetseg.g@ufe.edu.mn', 'C-403', 'FTC321 Финтек, ISM431 Мэдээллийн системийн стратеги', 20),
  ('Д.Хулан',        'Ахлах багш',        false, 'khulan.d@ufe.edu.mn',        'B401',  'DSA221 Өгөгдлийн бүтэц', 20),
  ('Л.Эрдэнэсайхан', 'Ахлах багш',        false, 'erdenesaikhan.l@ufe.edu.mn', 'B702',  'SWM231 Мобайл програмчлал, CGR321 Хүн ба компьютерын харилцаа', 20),
  ('Ц.Гүндэгмаа',    'Ахлах багш',        false, 'gundegmaa.ts@ufe.edu.mn',    'B702',  'DWM431 Өгөгдөл агуулах ба өгөгдөл олборлолт, ISA333 Системийн объект хандалтат зохиомж, DBD221 Их өгөгдлийн үндэс', 20),
  ('Б.Бат-Оргил',    'Ахлах багш',        false, 'bat-orgil.b@ufe.edu.mn',     'B702',  null, 20),
  ('Ш.Ганболд',      'Зөвлөх багш',       false, 'ganbold.sh@ufe.edu.mn',      'B702',  'DBM432 Өгөгдөл дүрслэл', 30),
  ('Б.Гэрэлтцолмон', 'Багш',              false, 'gerelttsolmon.b@ufe.edu.mn', null,    null, 40),
  ('Н.Хөгжилт',      'Багш',              false, 'hugejiletu.n@ufe.edu.mn',    null,    'DBP221 Өгөгдлийн шинжилгээний үндэс / Python', 40),
  ('А.Бямбабаяр',    'Дадлагажигч багш',  false, 'byambabayar.a@ufe.edu.mn',   null,    null, 50)
) as v(full_name, position, is_leader, email, room, courses, sort)
where not exists (select 1 from public.staff s where s.full_name = v.full_name);

select full_name, position, room from public.staff order by is_leader desc, sort, full_name;
