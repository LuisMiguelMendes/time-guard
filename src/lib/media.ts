import type { ItemKind } from './types'

export const LIMITS = {
  textChars: 4000,
  photoMB: 12,
  videoMB: 50, // igual ao limite do bucket
  audioMB: 20,
  perPerson: 30,
}

const ACCEPT: Record<Exclude<ItemKind, 'text'>, string> = {
  photo: 'image/*',
  video: 'video/*',
  audio: 'audio/*',
  music: 'audio/*',
}

export function acceptFor(kind: ItemKind): string {
  return kind === 'text' ? '' : ACCEPT[kind]
}

export function validateFile(kind: ItemKind, file: File): string | null {
  const mb = file.size / (1024 * 1024)
  if (kind === 'photo') {
    if (!file.type.startsWith('image/')) return 'Escolha um arquivo de imagem.'
    if (mb > LIMITS.photoMB) return `A foto passa de ${LIMITS.photoMB} MB.`
  }
  if (kind === 'video') {
    if (!file.type.startsWith('video/')) return 'Escolha um arquivo de vídeo.'
    if (mb > LIMITS.videoMB) return `O vídeo passa de ${LIMITS.videoMB} MB. Tente um trecho mais curto.`
  }
  if (kind === 'audio' || kind === 'music') {
    if (!file.type.startsWith('audio/')) return 'Escolha um arquivo de áudio.'
    if (mb > LIMITS.audioMB) return `O áudio passa de ${LIMITS.audioMB} MB.`
  }
  return null
}

/** Reduz fotos grandes no navegador antes do upload (economiza espaço e banda). */
export async function compressImage(file: File, maxDim = 2200, quality = 0.86): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return file
  }
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height))
    if (scale === 1 && file.size < 1.5 * 1024 * 1024) {
      bitmap.close()
      return file
    }
    const w = Math.round(bitmap.width * scale)
    const h = Math.round(bitmap.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(bitmap, 0, 0, w, h)
    bitmap.close()
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', quality))
    if (!blob || blob.size >= file.size) return file
    const name = file.name.replace(/\.[^.]+$/, '') + '.jpg'
    return new File([blob], name, { type: 'image/jpeg' })
  } catch {
    return file
  }
}

export function extensionOf(file: File): string {
  const fromName = file.name.split('.').pop()
  if (fromName && fromName.length <= 5 && fromName !== file.name) return fromName.toLowerCase()
  const fromMime = file.type.split('/')[1]
  return (fromMime || 'bin').replace(/[^a-z0-9]/gi, '').slice(0, 5)
}

export function prettySize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
