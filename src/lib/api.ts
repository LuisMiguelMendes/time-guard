import { supabase } from './supabase'
import { compressImage, extensionOf, validateFile } from './media'
import type {
  Capsule,
  CapsulePreview,
  CapsuleStats,
  Item,
  ItemKind,
  Member,
  MusicMeta,
} from './types'

const BUCKET = 'memories'

/* ------------------------------ Cápsulas ------------------------------ */

export async function listCapsules(): Promise<Capsule[]> {
  const { data, error } = await supabase
    .from('capsules')
    .select('*')
    .order('unlock_at', { ascending: true })
  if (error) throw error
  return (data ?? []) as Capsule[]
}

export async function getCapsule(id: string): Promise<Capsule> {
  const { data, error } = await supabase.from('capsules').select('*').eq('id', id).single()
  if (error) throw error
  return data as Capsule
}

export interface NewCapsule {
  title: string
  description?: string
  emblem: string
  cover: string
  seal_at: string
  unlock_at: string
}

export async function createCapsule(input: NewCapsule): Promise<Capsule> {
  const { data, error } = await supabase
    .from('capsules')
    .insert({
      title: input.title.trim(),
      description: input.description?.trim() || null,
      emblem: input.emblem,
      cover: input.cover,
      seal_at: input.seal_at,
      unlock_at: input.unlock_at,
    })
    .select('*')
    .single()
  if (error) throw error
  return data as Capsule
}

/**
 * Apaga o tomo (só o forjador). Pela Edge Function `delete-capsule`, que também limpa os arquivos
 * de todos os Guardiões no Storage. Se a função ainda não foi publicada, apaga só o registro
 * (cascata nas tabelas) e os arquivos do próprio forjador.
 */
export async function deleteCapsule(capsule: Pick<Capsule, 'id'>): Promise<void> {
  const { data, error } = await supabase.functions.invoke('delete-capsule', { body: { id: capsule.id } })
  if (!error && !(data && (data as { error?: string }).error)) return

  // Plano B: função não publicada / indisponível
  const mine = await supabase.from('items').select('storage_path').eq('capsule_id', capsule.id)
  const paths = ((mine.data ?? []) as { storage_path: string | null }[])
    .map((r) => r.storage_path)
    .filter((p): p is string => Boolean(p))
  if (paths.length) await supabase.storage.from(BUCKET).remove(paths)

  const { error: delErr, count } = await supabase.from('capsules').delete({ count: 'exact' }).eq('id', capsule.id)
  if (delErr) throw delErr
  if (!count) throw new Error('Só o forjador pode apagar este tomo.')
}

export async function sealCapsule(id: string): Promise<void> {
  const { error } = await supabase.rpc('seal_capsule', { cid: id })
  if (error) throw error
}

export async function getMembers(capsuleId: string): Promise<Member[]> {
  const { data, error } = await supabase
    .from('capsule_members')
    .select('capsule_id, user_id, role, joined_at, profile:profiles(id, display_name, avatar_url)')
    .eq('capsule_id', capsuleId)
    .order('joined_at', { ascending: true })
  if (error) throw error
  return (data ?? []) as unknown as Member[]
}

export async function getStats(capsuleId: string): Promise<CapsuleStats | null> {
  const { data, error } = await supabase.rpc('capsule_stats', { cid: capsuleId })
  if (error) throw error
  return (data as CapsuleStats | null) ?? null
}

/* ------------------------------ Convites ------------------------------ */

export async function getPreview(code: string): Promise<CapsulePreview | null> {
  const { data, error } = await supabase.rpc('capsule_preview', { code })
  if (error) throw error
  const rows = (data ?? []) as CapsulePreview[]
  return rows[0] ?? null
}

export async function joinCapsule(code: string): Promise<string> {
  const { data, error } = await supabase.rpc('join_capsule', { code })
  if (error) throw error
  return data as string
}

/* ------------------------------ Memórias ------------------------------ */

export async function listItems(capsuleId: string): Promise<Item[]> {
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .eq('capsule_id', capsuleId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []) as Item[]
}

export interface NewItem {
  capsuleId: string
  userId: string
  kind: ItemKind
  title?: string
  body?: string
  externalUrl?: string
  file?: File | null
  /** Prévia da música (artista, capa, serviço). */
  meta?: MusicMeta | null
}

export async function addItem(input: NewItem): Promise<Item> {
  let storage_path: string | null = null
  let mime: string | null = null
  let size_bytes: number | null = null

  if (input.file) {
    const problem = validateFile(input.kind, input.file)
    if (problem) throw new Error(problem)

    const file = input.kind === 'photo' ? await compressImage(input.file) : input.file
    const path = `${input.capsuleId}/${input.userId}/${crypto.randomUUID()}.${extensionOf(file)}`

    const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, {
      contentType: file.type || undefined,
      upsert: false,
    })
    if (upErr) throw upErr

    storage_path = path
    mime = file.type || null
    size_bytes = file.size
  }

  const row = {
    capsule_id: input.capsuleId,
    kind: input.kind,
    title: input.title?.trim() || null,
    body: input.body?.trim() || null,
    external_url: input.externalUrl?.trim() || null,
    storage_path,
    mime,
    size_bytes,
  }
  const hasMeta = Boolean(input.meta && (input.meta.artist || input.meta.cover || input.meta.provider))

  const payload: Record<string, unknown> = hasMeta ? { ...row, meta: input.meta } : row
  let { data, error } = await supabase
    .from('items')
    .insert(payload)
    .select('*')
    .single()

  // Banco ainda sem a migração 0003 (coluna `meta`): salva a música sem a prévia em vez de falhar.
  if (error && hasMeta && /meta/i.test(error.message ?? '')) {
    ;({ data, error } = await supabase.from('items').insert(row).select('*').single())
  }

  if (error) {
    // não deixa arquivo órfão se o registro falhar
    if (storage_path) await supabase.storage.from(BUCKET).remove([storage_path])
    throw error
  }
  return data as Item
}

export async function deleteItem(item: Item): Promise<void> {
  if (item.storage_path) {
    await supabase.storage.from(BUCKET).remove([item.storage_path])
  }
  const { error } = await supabase.from('items').delete().eq('id', item.id)
  if (error) throw error
}

/* ------------------------------- Perfil -------------------------------- */

const AVATAR_BUCKET = 'avatars'

/** Recorta no centro (quadrado) e reduz a foto de perfil antes do envio. */
async function squareAvatar(file: File, size = 320): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Não foi possível preparar a imagem.')
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
  bitmap.close()
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.88))
  if (!blob) throw new Error('Não foi possível preparar a imagem.')
  return blob
}

/** Envia a foto de perfil e devolve a URL pública. Apaga as fotos antigas da pessoa. */
export async function uploadAvatar(userId: string, file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem.')
  if (file.size > 10 * 1024 * 1024) throw new Error('A foto passa de 10 MB.')

  const blob = await squareAvatar(file)
  const path = `${userId}/${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(path, blob, {
    contentType: 'image/jpeg',
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw error

  // limpeza best-effort das fotos anteriores
  const old = await supabase.storage.from(AVATAR_BUCKET).list(userId)
  const stale = (old.data ?? []).map((f) => `${userId}/${f.name}`).filter((p) => p !== path)
  if (stale.length) await supabase.storage.from(AVATAR_BUCKET).remove(stale)

  return supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl
}

export async function removeAvatarFiles(userId: string): Promise<void> {
  const old = await supabase.storage.from(AVATAR_BUCKET).list(userId)
  const all = (old.data ?? []).map((f) => `${userId}/${f.name}`)
  if (all.length) await supabase.storage.from(AVATAR_BUCKET).remove(all)
}

export async function getSignedUrl(path: string, seconds = 3600): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, seconds)
  if (error) throw error
  return data.signedUrl
}

/** Traduz erros do Postgres/Supabase para mensagens do universo do app. */
export function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e)
  if (/row-level security/i.test(msg)) return 'Os selos não permitem isso agora.'
  if (/Invalid login credentials/i.test(msg)) return 'E-mail ou senha não conferem.'
  if (/already registered/i.test(msg)) return 'Este e-mail já tem uma conta.'
  return msg
}
