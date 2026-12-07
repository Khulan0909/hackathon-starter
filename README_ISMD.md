# ISMD тэнхимийн сайт

Supabase → SQL Editor дээр дарааллаар нь (өмнө ажиллуулсныг дахин хэрэггүй):
1. supabase/ismd_schema.sql
2. supabase/ismd_roles.sql
3. supabase/ismd_kinds.sql   ← Танилцах / Мэргэжлийн дадлага
4. supabase/ismd_staff_photos.sql ← багшийн зураг, дэлгэрэнгүй
5. supabase/ismd_staff_sync.sql   ← infosys-ийн албан ёсны багш нарын жагсаалт
6. supabase/ismd_v2.sql          ← ангилал, зар мэдээ, бүтээл, санал зөвлөмж, бүртгэл зарлах

Supabase → Authentication:
- "Allow new users to sign up" — АСААЛТТАЙ
- Email provider → "Confirm email" — УНТРААХ

Админ болох: сайт дээр бүртгүүлээд SQL Editor дээр
  update public.profiles set role = 'admin'
  where id = (select id from auth.users order by created_at desc limit 1)
  returning email, role;
