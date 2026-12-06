-- Supabase → SQL Editor дээр бүтнээр нь ажиллуулна.

create table if not exists public.notes (
  id bigint generated always as identity primary key,
  content text not null,
  created_at timestamptz not null default now()
);

alter table public.notes enable row level security;

-- АНХААР: Эдгээр policy нь хэн ч (нэвтрээгүй хүн ч) унших/бичих/устгах эрх өгнө.
-- Hackathon demo-д л тохиромжтой. Auth нэмбэл user_id баганаар хязгаарлаарай.
create policy "public read"   on public.notes for select using (true);
create policy "public insert" on public.notes for insert with check (true);
create policy "public delete" on public.notes for delete using (true);
