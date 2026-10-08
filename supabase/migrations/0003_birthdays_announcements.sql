-- Canım Ailem – doğum günleri ve duyurular
-- Supabase paneli > SQL Editor'e yapıştırıp bir kez çalıştırın.
-- 0001 ve 0002 çalıştırılmış olmalıdır.

-- ---------------------------------------------------------------------------
-- Doğum günü
-- ---------------------------------------------------------------------------

alter table public.profiles add column birth_date date;

grant update (birth_date) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Duyurular
-- ---------------------------------------------------------------------------

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index announcements_created_at_idx on public.announcements (created_at desc);

alter table public.announcements enable row level security;

revoke all on public.announcements from anon, authenticated;
grant select, insert, delete on public.announcements to authenticated;

create policy "Aile üyeleri duyuruları görebilir"
on public.announcements for select
to authenticated
using ((select public.is_family_member()));

create policy "Aile üyeleri kendi adına duyuru paylaşabilir"
on public.announcements for insert
to authenticated
with check ((select public.is_family_member()) and created_by = (select auth.uid()));

create policy "Duyuruyu yalnızca paylaşan silebilir"
on public.announcements for delete
to authenticated
using (created_by = (select auth.uid()));

alter publication supabase_realtime add table public.announcements;
