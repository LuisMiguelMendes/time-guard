import type { MusicMeta } from './types'

/**
 * Prévia de música: nome + capa (+ artista quando existe).
 * - Links: oEmbed público do Spotify, YouTube e SoundCloud (sem chave de API).
 * - Arquivos: tags ID3v2 do MP3 (título, artista e capa embutida).
 * Tudo é "melhor esforço": se algo falhar, quem chama cai no cartão simples.
 */

export interface MusicPreview extends MusicMeta {
  title: string | null
}

const PROVIDERS: { name: string; test: RegExp; oembed?: (url: string) => string }[] = [
  {
    name: 'Spotify',
    test: /(^|\.)spotify\.com$/i,
    oembed: (u) => `https://open.spotify.com/oembed?url=${encodeURIComponent(u)}`,
  },
  {
    name: 'YouTube',
    test: /(^|\.)(youtube\.com|youtu\.be)$/i,
    oembed: (u) => `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(u)}`,
  },
  {
    name: 'SoundCloud',
    test: /(^|\.)soundcloud\.com$/i,
    oembed: (u) => `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(u)}`,
  },
  { name: 'Apple Music', test: /(^|\.)music\.apple\.com$/i },
  { name: 'Deezer', test: /(^|\.)deezer\.com$/i },
  { name: 'Tidal', test: /(^|\.)tidal\.com$/i },
]

export function parseHttpUrl(raw: string): URL | null {
  try {
    const u = new URL(raw.trim())
    return u.protocol === 'https:' || u.protocol === 'http:' ? u : null
  } catch {
    return null
  }
}

/** "Spotify", "YouTube"… ou o domínio do link quando o serviço é desconhecido. */
export function providerName(raw: string): string | null {
  const u = parseHttpUrl(raw)
  if (!u) return null
  const known = PROVIDERS.find((p) => p.test.test(u.hostname))
  return known?.name ?? u.hostname.replace(/^www\./, '')
}

/** Busca título/capa de um link de música. Devolve só o nome do serviço se não houver oEmbed. */
export async function fetchLinkPreview(raw: string, signal?: AbortSignal): Promise<MusicPreview | null> {
  const u = parseHttpUrl(raw)
  if (!u) return null
  const provider = PROVIDERS.find((p) => p.test.test(u.hostname))
  const base: MusicPreview = { title: null, artist: null, cover: null, provider: providerName(raw) }
  if (!provider?.oembed) return base

  try {
    const timeout = new AbortController()
    const timer = window.setTimeout(() => timeout.abort(), 7000)
    signal?.addEventListener('abort', () => timeout.abort())
    const res = await fetch(provider.oembed(u.toString()), { signal: timeout.signal })
    window.clearTimeout(timer)
    if (!res.ok) return base
    const j = (await res.json()) as { title?: string; author_name?: string; thumbnail_url?: string }
    return {
      title: j.title?.trim() || null,
      // No Spotify o oEmbed não traz artista; no YouTube/SoundCloud "author_name" é o canal/artista.
      artist: provider.name === 'Spotify' ? null : j.author_name?.trim() || null,
      cover: j.thumbnail_url?.startsWith('https://') ? j.thumbnail_url : null,
      provider: provider.name,
    }
  } catch {
    return base
  }
}

/* ------------------------------ ID3v2 (MP3) ------------------------------ */

function synchsafe(b: Uint8Array, o: number): number {
  return ((b[o] & 0x7f) << 21) | ((b[o + 1] & 0x7f) << 14) | ((b[o + 2] & 0x7f) << 7) | (b[o + 3] & 0x7f)
}

function be32(b: Uint8Array, o: number): number {
  return ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0
}

function decode(bytes: Uint8Array, enc: number): string {
  const label = enc === 1 ? 'utf-16' : enc === 2 ? 'utf-16be' : enc === 3 ? 'utf-8' : 'iso-8859-1'
  return new TextDecoder(label).decode(bytes).replace(/\0+$/g, '').trim()
}

/** Posição do terminador nulo (1 byte, ou 2 em UTF-16) a partir de `start`. */
function nullAt(b: Uint8Array, start: number, enc: number): number {
  const wide = enc === 1 || enc === 2
  for (let i = start; i < b.length - (wide ? 1 : 0); i += wide ? 2 : 1) {
    if (b[i] === 0 && (!wide || b[i + 1] === 0)) return i
  }
  return b.length
}

async function shrinkCover(bytes: Uint8Array, mime: string, size = 192): Promise<string | null> {
  try {
    const bitmap = await createImageBitmap(new Blob([bytes as BlobPart], { type: mime || 'image/jpeg' }))
    const side = Math.min(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
    bitmap.close()
    return canvas.toDataURL('image/jpeg', 0.8)
  } catch {
    return null
  }
}

/** Lê título, artista e capa de um MP3 (ID3v2.3/2.4). Outros formatos devolvem tudo vazio. */
export async function readAudioTags(file: File): Promise<MusicPreview> {
  const empty: MusicPreview = { title: null, artist: null, cover: null, provider: null }
  try {
    const head = new Uint8Array(await file.slice(0, 10).arrayBuffer())
    if (head[0] !== 0x49 || head[1] !== 0x44 || head[2] !== 0x33) return empty // "ID3"
    const version = head[3]
    if (version !== 3 && version !== 4) return empty
    const tagSize = Math.min(synchsafe(head, 6), 6 * 1024 * 1024)
    const b = new Uint8Array(await file.slice(10, 10 + tagSize).arrayBuffer())

    const out = { ...empty }
    let pos = 0
    // pula o cabeçalho estendido, se houver
    if (head[5] & 0x40) pos += version === 4 ? synchsafe(b, 0) : be32(b, 0) + 4

    while (pos + 10 <= b.length) {
      const id = String.fromCharCode(b[pos], b[pos + 1], b[pos + 2], b[pos + 3])
      if (!/^[A-Z0-9]{4}$/.test(id)) break
      const size = version === 4 ? synchsafe(b, pos + 4) : be32(b, pos + 4)
      const start = pos + 10
      const end = start + size
      if (size <= 0 || end > b.length) break
      const f = b.subarray(start, end)

      if ((id === 'TIT2' || id === 'TPE1') && f.length > 1) {
        const text = decode(f.subarray(1), f[0])
        if (id === 'TIT2') out.title = text || null
        else out.artist = text || null
      } else if (id === 'APIC' && !out.cover) {
        const enc = f[0]
        const mimeEnd = nullAt(f, 1, 0)
        const mime = new TextDecoder('iso-8859-1').decode(f.subarray(1, mimeEnd))
        const descStart = mimeEnd + 2 // pula o terminador e o byte "tipo da imagem"
        const descEnd = nullAt(f, descStart, enc)
        const data = f.subarray(descEnd + (enc === 1 || enc === 2 ? 2 : 1))
        out.cover = await shrinkCover(data, mime.includes('/') ? mime : 'image/jpeg')
      }
      pos = end
    }
    return out
  } catch {
    return empty
  }
}

/** "minha_musica-final.mp3" → "minha musica final" */
export function titleFromFileName(name: string): string {
  return name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
}
