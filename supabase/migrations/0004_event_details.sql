-- Canım Ailem – "belki" yanıtı, misafir sayısı, etkinlik yorumları ve "kim ne getiriyor" listesi
-- Supabase paneli > SQL Editor'e yapıştırıp bir kez çalıştırın.
-- 0001, 0002 ve 0003 çalıştırılmış olmalıdır.

-- ---------------------------------------------------------------------------
-- Katılım: "belki" yanıtı ve yanında getirilen kişi sayısı
-- ---------------------------------------------------------------------------

alter table public.rsvps
  drop constraint rsvps_status_check,
  add constraint rsvps_status_check check (status in ('going', 'maybe', 'not_going')),
  add column guests smallint not null default 0 check (guests between 0 and 20);

-- ---------------------------------------------------------------------------
-- Etkinlik yorumları
-- ---------------------------------------------------------------------------

create table public.event_comments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  created_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create index event_comments_event_id_idx on public.event_comments (event_id, created_at);

alter table public.event_comments enable row level security;

revoke all on public.event_comments from anon, authenticated;
grant select, insert, delete on public.event_comments to authenticated;

create policy "Aile üyeleri yorumları görebilir"
on public.event_comments for select
to authenticated
using ((select public.is_family_member()));

create policy "Aile üyeleri kendi adına yorum yazabilir"
on public.event_comments for insert
to authenticated
with check ((select public.is_family_member()) and created_by = (select auth.uid()));

create policy "Yorumu yalnızca yazan silebilir"
on public.event_comments for delete
to authenticated
using (created_by = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Kim ne getiriyor
-- ---------------------------------------------------------------------------

create table public.event_items (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  created_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- Boşsa henüz kimse üstlenmemiştir.
  claimed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index event_items_event_id_idx on public.event_items (event_id, created_at);

alter table public.event_items enable row level security;

revoke all on public.event_items from anon, authenticated;
grant select, insert, delete on public.event_items to authenticated;
grant update (claimed_by) on public.event_items to authenticated;

create policy "Aile üyeleri listeyi görebilir"
on public.event_items for select
to authenticated
using ((select public.is_family_member()));

create policy "Aile üyeleri listeye madde ekleyebilir"
on public.event_items for insert
to authenticated
with check (
  (select public.is_family_member())
  and created_by = (select auth.uid())
  and (claimed_by is null or claimed_by = (select auth.uid()))
);

-- Boştaki maddeyi herkes üstlenebilir; üstlenilmiş maddeyi yalnızca üstlenen bırakabilir.
create policy "Aile üyeleri madde üstlenebilir veya bırakabilir"
on public.event_items for update
to authenticated
using (
  (select public.is_family_member())
  and (claimed_by is null or claimed_by = (select auth.uid()))
)
with check (claimed_by is null or claimed_by = (select auth.uid()));

create policy "Maddeyi ekleyen veya etkinlik sahibi silebilir"
on public.event_items for delete
to authenticated
using (
  created_by = (select auth.uid())
  or exists (
    select 1 from public.events e
    where e.id = event_id and e.created_by = (select auth.uid())
  )
);

-- ---------------------------------------------------------------------------
-- Canlı güncelleme (Realtime)
-- ---------------------------------------------------------------------------

alter publication supabase_realtime add table public.event_comments, public.event_items;
