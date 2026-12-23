export type ItemKind = 'text' | 'photo' | 'video' | 'audio' | 'music'

export interface Profile {
  id: string
  display_name: string
  avatar_url: string | null
}

export interface Capsule {
  id: string
  owner_id: string
  title: string
  description: string | null
  emblem: string
  cover: string
  invite_code: string
  seal_at: string
  unlock_at: string
  unlock_notified_at: string | null
  created_at: string
}

export interface Member {
  capsule_id: string
  user_id: string
  role: 'owner' | 'guardian'
  joined_at: string
  profile: Profile | null
}

/** Dados extras de uma música (prévia estilo Spotify). Vem do oEmbed do link ou das tags do arquivo. */
export interface MusicMeta {
  artist?: string | null
  /** URL da capa, ou um data: URL pequeno quando vem do arquivo de áudio. */
  cover?: string | null
  /** Nome do serviço: Spotify, YouTube, SoundCloud… */
  provider?: string | null
}

export interface Item {
  id: string
  capsule_id: string
  author_id: string
  kind: ItemKind
  title: string | null
  body: string | null
  storage_path: string | null
  external_url: string | null
  mime: string | null
  size_bytes: number | null
  /** Prévia da música (coluna `meta`, migração 0003). */
  meta?: MusicMeta | null
  created_at: string
  /** Só no modo demonstração: URL local já resolvida. */
  demo_url?: string
}

export interface CapsuleStats {
  member_count: number
  item_count: number
  my_item_count: number
}

export interface CapsulePreview {
  id: string
  title: string
  description: string | null
  emblem: string
  cover: string
  seal_at: string
  unlock_at: string
  member_count: number
  owner_name: string | null
}

export type CapsulePhase = 'writing' | 'sealed' | 'unlocked'
