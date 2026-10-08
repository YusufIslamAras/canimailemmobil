-- Canım Ailem – 1. adım: profiller ve aile davet kodu
-- Supabase paneli > SQL Editor'e yapıştırıp bir kez çalıştırın.
-- ÖNCE en alttaki davet kodunu kendi kodunuzla değiştirin.

-- ---------------------------------------------------------------------------
-- Tablolar
-- ---------------------------------------------------------------------------

-- Bir kullanıcının burada satırı varsa aile üyesidir; satır yalnızca
-- join_family() üzerinden, doğru davet koduyla oluşturulabilir.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 50),
  last_name text not null check (char_length(last_name) between 1 and 50),
  phone text not null check (char_length(phone) between 7 and 20),
  relation text not null check (char_length(relation) between 1 and 80),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Tek satırlık ayar tablosu. Politika tanımlı olmadığı için istemciden okunamaz.
create table public.family_settings (
  id boolean primary key default true check (id),
  invite_code text not null check (char_length(invite_code) >= 8)
);

alter table public.profiles enable row level security;
alter table public.family_settings enable row level security;

-- ---------------------------------------------------------------------------
-- Yardımcı fonksiyonlar
-- ---------------------------------------------------------------------------

-- Politikalar içinde kullanılır. security definer olduğu için profiles
-- üzerindeki RLS'e takılmaz (aksi halde politika kendini sonsuza dek çağırır).
create function public.is_family_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()));
$$;

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Davet kodunu doğrular ve çağıran kullanıcının profilini oluşturur.
create function public.join_family(
  p_invite_code text,
  p_first_name text,
  p_last_name text,
  p_phone text,
  p_relation text
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles;
begin
  if (select auth.uid()) is null then
    raise exception 'not_authenticated';
  end if;

  if not exists (
    select 1 from public.family_settings where invite_code = trim(p_invite_code)
  ) then
    raise exception 'invalid_invite_code';
  end if;

  insert into public.profiles (id, first_name, last_name, phone, relation)
  values (
    (select auth.uid()),
    trim(p_first_name),
    trim(p_last_name),
    trim(p_phone),
    trim(p_relation)
  )
  on conflict (id) do update
    set first_name = excluded.first_name,
        last_name = excluded.last_name,
        phone = excluded.phone,
        relation = excluded.relation
  returning * into v_profile;

  return v_profile;
end;
$$;

-- ---------------------------------------------------------------------------
-- Yetkiler
-- ---------------------------------------------------------------------------

revoke all on public.profiles from anon, authenticated;
revoke all on public.family_settings from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (first_name, last_name, phone, relation, avatar_url)
  on public.profiles to authenticated;

revoke execute on function public.join_family(text, text, text, text, text) from public, anon;
grant execute on function public.join_family(text, text, text, text, text) to authenticated;

revoke execute on function public.is_family_member() from public, anon;
grant execute on function public.is_family_member() to authenticated;

-- ---------------------------------------------------------------------------
-- RLS politikaları
-- ---------------------------------------------------------------------------

create policy "Aile üyeleri tüm profilleri görebilir"
on public.profiles for select
to authenticated
using ((select public.is_family_member()));

create policy "Herkes yalnızca kendi profilini güncelleyebilir"
on public.profiles for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Davet kodu – ÇALIŞTIRMADAN ÖNCE DEĞİŞTİRİN (en az 8 karakter, tahmin edilmesi zor)
-- ---------------------------------------------------------------------------

insert into public.family_settings (invite_code) values ('BURAYA-DAVET-KODU');
