-- Canım Ailem – 4. ve 5. adım: etkinlikler ve katılım durumu (LCV)
-- Supabase paneli > SQL Editor'e yapıştırıp bir kez çalıştırın.
-- 0001_profiles.sql çalıştırılmış olmalıdır.

-- ---------------------------------------------------------------------------
-- Tablolar
-- ---------------------------------------------------------------------------

create table public.events (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  description text check (char_length(description) <= 1000),
  location text check (char_length(location) <= 200),
  starts_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index events_starts_at_idx on public.events (starts_at);

-- Her üyenin bir etkinlik için tek bir yanıtı olur.
create table public.rsvps (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  status text not null check (status in ('going', 'not_going')),
  updated_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create index rsvps_user_id_idx on public.rsvps (user_id);

create trigger rsvps_set_updated_at
before update on public.rsvps
for each row execute function public.set_updated_at();

alter table public.events enable row level security;
alter table public.rsvps enable row level security;

-- ---------------------------------------------------------------------------
-- Yetkiler
-- ---------------------------------------------------------------------------

revoke all on public.events from anon, authenticated;
revoke all on public.rsvps from anon, authenticated;

grant select, insert, delete on public.events to authenticated;
grant update (title, description, location, starts_at) on public.events to authenticated;

grant select, insert, update, delete on public.rsvps to authenticated;

-- ---------------------------------------------------------------------------
-- RLS politikaları – etkinlikler
-- ---------------------------------------------------------------------------

create policy "Aile üyeleri etkinlikleri görebilir"
on public.events for select
to authenticated
using ((select public.is_family_member()));

create policy "Aile üyeleri kendi adına etkinlik ekleyebilir"
on public.events for insert
to authenticated
with check ((select public.is_family_member()) and created_by = (select auth.uid()));

create policy "Etkinliği yalnızca oluşturan güncelleyebilir"
on public.events for update
to authenticated
using (created_by = (select auth.uid()))
with check (created_by = (select auth.uid()));

create policy "Etkinliği yalnızca oluşturan silebilir"
on public.events for delete
to authenticated
using (created_by = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- RLS politikaları – katılım durumu
-- ---------------------------------------------------------------------------

create policy "Aile üyeleri katılım durumlarını görebilir"
on public.rsvps for select
to authenticated
using ((select public.is_family_member()));

create policy "Aile üyeleri kendi yanıtını ekleyebilir"
on public.rsvps for insert
to authenticated
with check ((select public.is_family_member()) and user_id = (select auth.uid()));

create policy "Herkes yalnızca kendi yanıtını değiştirebilir"
on public.rsvps for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "Herkes yalnızca kendi yanıtını silebilir"
on public.rsvps for delete
to authenticated
using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Canlı güncelleme (Realtime)
-- ---------------------------------------------------------------------------

alter publication supabase_realtime add table public.events, public.rsvps;
