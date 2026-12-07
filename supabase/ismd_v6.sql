-- ISMD v6 — мэргэжлийн дадлагын тайлан (бүртгэл хаагдсаны дараа), жишээ нийтлэлийн зохиогч

-- Мэргэжлийн дадлагын тайланг бүртгэл хаагдсаны дараа илгээнэ
create or replace function public.submit_report(p_kind text, p_url text)
returns boolean language plpgsql security definer set search_path = public
as $$
declare n int;
begin
  if p_url is null or p_url !~* '^https?://' then return false; end if;
  if p_kind <> 'professional' or public.current_period(p_kind) is not null then return false; end if;
  update public.internship_applications set report_url = p_url
   where student_id = auth.uid() and kind = p_kind;
  get diagnostics n = row_count;
  return n > 0;
end $$;
grant execute on function public.submit_report(text, text) to authenticated;

-- Жишээ нийтлэлүүдийг Khulan ochir (b23fa1240) оюутны бүртгэлд шилжүүлнэ
update public.experiences e
   set author_id = p.id, author_name = coalesce(nullif(p.full_name, ''), p.email), is_alumni = false
  from public.profiles p
 where lower(p.email) = 'b23fa1240@ufe.edu.mn' and e.author_name = 'Жишээ нийтлэл';

select author_name, title from public.experiences order by created_at;
