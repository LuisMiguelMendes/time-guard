-- =====================================================================
-- TIME GUARD — esquema inicial
-- Rode no SQL Editor do Supabase (ou via `supabase db push`).
--
-- Regra de ouro: o bloqueio por data vive AQUI, no banco e no storage.
-- O navegador nunca decide se algo está liberado.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Perfis
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Guardião',
  avatar_url text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      split_part(new.email, '@', 1),
      'Guardião'
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Cápsulas (tomos)
-- ---------------------------------------------------------------------
create table public.capsules (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  description text check (char_length(description) <= 500),
  emblem text not null default 'hourglass',
  cover text not null default 'bordo',
  invite_code text not null unique default encode(gen_random_bytes(6), 'hex'),
  seal_at timestamptz not null,     -- depois disso ninguém adiciona nada
  unlock_at timestamptz not null,   -- quando o tomo se abre
  unlock_notified_at timestamptz,
  created_at timestamptz not null default now(),
  constraint capsule_seal_before_unlock check (seal_at <= unlock_at),
  constraint capsule_unlock_after_creation check (unlock_at > created_at),
  constraint capsule_unlock_max_10y check (unlock_at <= created_at + interval '10 years')
);

create index capsules_unlock_idx on public.capsules (unlock_at);

create table public.capsule_members (
  capsule_id uuid not null references public.capsules (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'guardian' check (role in ('owner', 'guardian')),
  joined_at timestamptz not null default now(),
  primary key (capsule_id, user_id)
);

create index capsule_members_user_idx on public.capsule_members (user_id);

-- ---------------------------------------------------------------------
-- Memórias (itens)
-- ---------------------------------------------------------------------
create table public.items (
  id uuid primary key default gen_random_uuid(),
  capsule_id uuid not null references public.capsules (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('text', 'photo', 'video', 'audio', 'music')),
  title text check (char_length(title) <= 120),
  body text check (char_length(body) <= 4000),
  storage_path text,
  external_url text,
  mime text,
  size_bytes bigint,
  created_at timestamptz not null default now(),
  constraint item_has_content check (body is not null or storage_path is not null or external_url is not null)
);

create index items_capsule_idx on public.items (capsule_id, created_at);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  capsule_id uuid not null references public.capsules (id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- Funções auxiliares (security definer evita recursão de RLS)
-- ---------------------------------------------------------------------
create or replace function public.is_member(cid uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.capsule_members
    where capsule_id = cid and user_id = auth.uid()
  );
$$;

create or replace function public.is_sealed(cid uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce((select seal_at <= now() from public.capsules where id = cid), true);
$$;

create or replace function public.is_unlocked(cid uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce((select unlock_at <= now() from public.capsules where id = cid), false);
$$;

create or replace function public.shares_capsule(uid uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.capsule_members a
    join public.capsule_members b on a.capsule_id = b.capsule_id
    where a.user_id = auth.uid() and b.user_id = uid
  );
$$;

-- ---------------------------------------------------------------------
-- Gatilhos
-- ---------------------------------------------------------------------

-- O dono entra automaticamente como membro
create or replace function public.add_owner_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.capsule_members (capsule_id, user_id, role)
  values (new.id, new.owner_id, 'owner');
  return new;
end;
$$;

create trigger capsules_add_owner
  after insert on public.capsules
  for each row execute function public.add_owner_member();

-- O tempo nunca anda para trás, e um tomo lacrado não muda de datas
create or replace function public.capsules_guard()
returns trigger
language plpgsql
as $$
begin
  if new.owner_id <> old.owner_id or new.invite_code <> old.invite_code then
    raise exception 'Campos imutáveis.';
  end if;
  if new.unlock_at < old.unlock_at then
    raise exception 'O tempo não pode ser encurtado.';
  end if;
  if old.seal_at <= now() and (new.seal_at <> old.seal_at or new.unlock_at <> old.unlock_at) then
    raise exception 'Este tomo já foi lacrado.';
  end if;
  return new;
end;
$$;

create trigger capsules_guard_update
  before update on public.capsules
  for each row execute function public.capsules_guard();

-- Limite de memórias por pessoa em cada tomo
create or replace function public.items_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.items where capsule_id = new.capsule_id and author_id = new.author_id) >= 30 then
    raise exception 'Limite de 30 memórias por Guardião neste tomo.';
  end if;
  return new;
end;
$$;

create trigger items_limit_insert
  before insert on public.items
  for each row execute function public.items_limit();

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.capsules enable row level security;
alter table public.capsule_members enable row level security;
alter table public.items enable row level security;
alter table public.notifications enable row level security;

-- Privilégios SQL são distintos das policies de RLS. O cliente da aplicação
-- usa o papel authenticated e precisa dos privilégios abaixo para consultar
-- e alterar as linhas permitidas pelas policies.
grant select, insert, update, delete on public.capsules to authenticated;
grant select, update on public.profiles to authenticated;
grant select, delete on public.capsule_members to authenticated;
grant select, insert, delete on public.items to authenticated;
grant select, update on public.notifications to authenticated;

-- Perfis: o seu e os de quem divide um tomo com você
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.shares_capsule(id));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Cápsulas
create policy capsules_select on public.capsules
  for select to authenticated
  using (owner_id = auth.uid() or public.is_member(id));

create policy capsules_insert on public.capsules
  for insert to authenticated
  with check (owner_id = auth.uid());

create policy capsules_update_owner on public.capsules
  for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy capsules_delete_owner on public.capsules
  for delete to authenticated
  using (owner_id = auth.uid() and unlock_at > now());

-- Membros (entrada só via join_capsule)
create policy members_select on public.capsule_members
  for select to authenticated
  using (public.is_member(capsule_id));

create policy members_leave on public.capsule_members
  for delete to authenticated
  using (user_id = auth.uid() and role <> 'owner' and not public.is_sealed(capsule_id));

-- Itens: CONTRIBUIÇÃO CEGA.
-- Antes da abertura, você só vê o que você mesmo inscreveu.
create policy items_select on public.items
  for select to authenticated
  using (
    author_id = auth.uid()
    or (public.is_member(capsule_id) and public.is_unlocked(capsule_id))
  );

create policy items_insert on public.items
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and public.is_member(capsule_id)
    and not public.is_sealed(capsule_id)
  );

create policy items_delete on public.items
  for delete to authenticated
  using (author_id = auth.uid() and not public.is_sealed(capsule_id));

-- Notificações
create policy notifications_select on public.notifications
  for select to authenticated using (user_id = auth.uid());

create policy notifications_update on public.notifications
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------

-- Pré-visualização do convite (não exige ser membro)
create or replace function public.capsule_preview(code text)
returns table (
  id uuid,
  title text,
  description text,
  emblem text,
  cover text,
  seal_at timestamptz,
  unlock_at timestamptz,
  member_count bigint,
  owner_name text
)
language sql
security definer
stable
set search_path = public
as $$
  select
    c.id, c.title, c.description, c.emblem, c.cover, c.seal_at, c.unlock_at,
    (select count(*) from public.capsule_members m where m.capsule_id = c.id),
    (select p.display_name from public.profiles p where p.id = c.owner_id)
  from public.capsules c
  where c.invite_code = code;
$$;

grant execute on function public.capsule_preview(text) to anon, authenticated;

-- Aceitar convite (permitido até o tomo se abrir)
create or replace function public.join_capsule(code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  cid uuid;
  opened boolean;
begin
  if auth.uid() is null then
    raise exception 'Faça login para aceitar o convite.';
  end if;

  select c.id, c.unlock_at <= now() into cid, opened
  from public.capsules c where c.invite_code = code;

  if cid is null then
    raise exception 'Convite inválido.';
  end if;
  if opened then
    raise exception 'Este tomo já foi aberto.';
  end if;

  insert into public.capsule_members (capsule_id, user_id)
  values (cid, auth.uid())
  on conflict do nothing;

  return cid;
end;
$$;

grant execute on function public.join_capsule(text) to authenticated;

-- Números do tomo sem revelar conteúdo
create or replace function public.capsule_stats(cid uuid)
returns json
language sql
security definer
stable
set search_path = public
as $$
  select case when public.is_member(cid) then
    json_build_object(
      'member_count', (select count(*) from public.capsule_members where capsule_id = cid),
      'item_count', (select count(*) from public.items where capsule_id = cid),
      'my_item_count', (select count(*) from public.items where capsule_id = cid and author_id = auth.uid())
    )
  else null end;
$$;

grant execute on function public.capsule_stats(uuid) to authenticated;

-- Lacrar agora (só o dono, só antes do selamento)
create or replace function public.seal_capsule(cid uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.capsules
     set seal_at = now()
   where id = cid and owner_id = auth.uid() and seal_at > now();

  if not found then
    raise exception 'Não foi possível lacrar o tomo.';
  end if;
end;
$$;

grant execute on function public.seal_capsule(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Storage: bucket privado "memories"
-- Caminho dos arquivos: <capsule_id>/<author_id>/<arquivo>
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('memories', 'memories', false, 52428800)
on conflict (id) do nothing;

create policy memories_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'memories'
    and (storage.foldername(name))[2] = auth.uid()::text
    and public.is_member(((storage.foldername(name))[1])::uuid)
    and not public.is_sealed(((storage.foldername(name))[1])::uuid)
  );

-- Ler/gerar URL assinada: o autor sempre; os demais só depois da abertura
create policy memories_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'memories'
    and (
      (storage.foldername(name))[2] = auth.uid()::text
      or (
        public.is_member(((storage.foldername(name))[1])::uuid)
        and public.is_unlocked(((storage.foldername(name))[1])::uuid)
      )
    )
  );

create policy memories_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'memories'
    and (storage.foldername(name))[2] = auth.uid()::text
    and not public.is_sealed(((storage.foldername(name))[1])::uuid)
  );

-- Realtime para notificações
alter publication supabase_realtime add table public.notifications;
