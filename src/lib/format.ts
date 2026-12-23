import type { CapsulePhase } from './types'

export function capsulePhase(
  c: { seal_at: string; unlock_at: string },
  now: number = Date.now(),
): CapsulePhase {
  if (new Date(c.unlock_at).getTime() <= now) return 'unlocked'
  if (new Date(c.seal_at).getTime() <= now) return 'sealed'
  return 'writing'
}

/** 0..1 — quanto do tempo entre a criação e a abertura já passou. */
export function elapsedProgress(
  c: { created_at: string; unlock_at: string },
  now: number = Date.now(),
): number {
  const a = new Date(c.created_at).getTime()
  const b = new Date(c.unlock_at).getTime()
  if (b <= a) return 1
  return Math.min(1, Math.max(0, (now - a) / (b - a)))
}

export function splitDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const days = Math.floor(total / 86400)
  const hours = Math.floor((total % 86400) / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return { days, hours, minutes, seconds, done: total <= 0 }
}

export function formatDate(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
}

export function formatDateTime(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatShort(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
}

/** Valor para <input type="datetime-local"> no fuso local. */
export function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function addDays(d: Date, days: number): Date {
  const r = new Date(d)
  r.setDate(r.getDate() + days)
  return r
}

export function addMonths(d: Date, months: number): Date {
  const r = new Date(d)
  r.setMonth(r.getMonth() + months)
  return r
}

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

/** "daqui a 3 anos", "daqui a 12 dias"… */
export function humanSpan(ms: number): string {
  const days = Math.round(ms / 86400000)
  if (days >= 730) return plural(Math.round(days / 365), 'ano', 'anos')
  if (days >= 60) return plural(Math.round(days / 30), 'mês', 'meses')
  if (days >= 1) return plural(days, 'dia', 'dias')
  const hours = Math.round(ms / 3600000)
  if (hours >= 1) return plural(hours, 'hora', 'horas')
  return 'instantes'
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  const a = parts[0][0] ?? ''
  const b = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return (a + b).toUpperCase()
}

export const KIND_LABEL: Record<string, string> = {
  text: 'Mensagem',
  photo: 'Foto',
  video: 'Vídeo',
  audio: 'Áudio',
  music: 'Música',
}

export const KIND_LABEL_PLURAL: Record<string, string> = {
  text: 'mensagens',
  photo: 'fotos',
  video: 'vídeos',
  audio: 'áudios',
  music: 'músicas',
}

/** Chave do localStorage que marca que o selo deste tomo já foi quebrado neste aparelho. */
export function openedKey(id: string) {
  return `tg:opened:${id}`
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}
