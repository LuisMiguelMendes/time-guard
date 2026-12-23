-- =====================================================================
-- TIME GUARD — migração 0003
--   1) Foto de perfil (bucket público "avatars") e limite do nome
--   2) Prévia de música (coluna items.meta: artista, capa, serviço)
--   3) O forjador pode apagar o tomo a qualquer momento
-- Rode no SQL Editor do Supabase, depois da 0001 e da 0002. Pode rodar de novo sem problema.
-- Nada aqui mexe nas regras de bloqueio: contribuição cega, unlock_at que nunca diminui
-- e tomo lacrado sem mudar de datas continuam exatamente como na 0001.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Perfil
-- ---------------------------------------------------------------------

-- Nome entre 1 e 40 caracteres. "not valid": vale para o que for gravado daqui pra frente
-- e não derruba perfis antigos (ex.: nome tirado de um e-mail comprido).
alter table public.profiles drop constraint if exists profiles_display_name_len;
alter table public.profiles
  add constraint profiles_display_name_len
  check (char_length(btrim(display_name)) between 1 and 40) not valid;

-- Fotos de perfil ficam num bucket PÚBLICO (como em qualquer rede social): a URL funciona
-- em <img>. O caminho tem um UUID aleatório, então não dá para "adivinhar" a foto de alguém.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = 2097152,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Cada pessoa só mexe na própria pasta: avatars/<user_id>/arquivo
drop policy if exists avatars_insert on storage.objects;
create policy avatars_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists avatars_select_own on storage.objects;
create policy avatars_select_own on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists avatars_delete_own on storage.objects;
create policy avatars_delete_own on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------
-- 2) Prévia de música
-- ---------------------------------------------------------------------
alter table public.items add column if not exists meta jsonb;

alter table public.items drop constraint if exists items_meta_size;
alter table public.items
  add constraint items_meta_size
  check (meta is null or octet_length(meta::text) <= 30000);

-- ---------------------------------------------------------------------
-- 3) Apagar tomo
-- Antes: só o forjador e só antes da abertura (unlock_at > now()).
-- Agora: o forjador apaga quando quiser. Tudo que depende do tomo (membros, memórias,
-- notificações) sai junto por ON DELETE CASCADE.
-- Para voltar à regra antiga:  using (owner_id = auth.uid() and unlock_at > now())
-- ---------------------------------------------------------------------
drop policy if exists capsules_delete_owner on public.capsules;
create policy capsules_delete_owner on public.capsules
  for delete to authenticated
  using (owner_id = auth.uid());
