import type { Capsule, Item, ItemKind, Member } from './types'

export interface WrappedData {
  capsule: Capsule
  members: Member[]
  items: Item[]
  daysSealed: number
  total: number
  counts: Record<ItemKind, number>
  guardians: { member: Member; count: number }[]
  first: Item | null
  last: Item | null
  featuredText: Item | null
  timeline: Item[]
  busiestMonth: string | null
}

export function authorName(members: Member[], authorId: string): string {
  return members.find((m) => m.user_id === authorId)?.profile?.display_name ?? 'Um Guardião'
}

export function authorAvatar(members: Member[], authorId: string): string | null {
  return members.find((m) => m.user_id === authorId)?.profile?.avatar_url ?? null
}

export function buildWrapped(capsule: Capsule, members: Member[], items: Item[]): WrappedData {
  const sorted = [...items].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  )

  const counts: Record<ItemKind, number> = { text: 0, photo: 0, video: 0, audio: 0, music: 0 }
  const perAuthor = new Map<string, number>()
  const perMonth = new Map<string, number>()

  for (const it of sorted) {
    counts[it.kind]++
    perAuthor.set(it.author_id, (perAuthor.get(it.author_id) ?? 0) + 1)
    const d = new Date(it.created_at)
    const key = `${d.getFullYear()}-${d.getMonth()}`
    perMonth.set(key, (perMonth.get(key) ?? 0) + 1)
  }

  const guardians = members
    .map((member) => ({ member, count: perAuthor.get(member.user_id) ?? 0 }))
    .sort((a, b) => b.count - a.count)

  const texts = sorted.filter((i) => i.kind === 'text' && i.body)
  const nice = texts.filter((t) => (t.body?.length ?? 0) >= 40 && (t.body?.length ?? 0) <= 420)
  const pool = nice.length ? nice : texts
  const featuredText = pool.length
    ? [...pool].sort((a, b) => (b.body?.length ?? 0) - (a.body?.length ?? 0))[Math.min(1, pool.length - 1)]
    : null

  // Linha do tempo: fotos, textos, vídeos e músicas, no máximo 10, espaçados
  const visual = sorted.filter((i) => i.kind === 'photo' || i.kind === 'text' || i.kind === 'video' || i.kind === 'music')
  const timeline = sample(visual, 10)

  let busiestMonth: string | null = null
  let best = 0
  for (const [key, n] of perMonth) {
    if (n > best) {
      best = n
      const [y, m] = key.split('-').map(Number)
      busiestMonth = new Date(y, m, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
    }
  }

  const span = new Date(capsule.unlock_at).getTime() - new Date(capsule.created_at).getTime()

  return {
    capsule,
    members,
    items: sorted,
    daysSealed: Math.max(1, Math.round(span / 86400000)),
    total: sorted.length,
    counts,
    guardians,
    first: sorted[0] ?? null,
    last: sorted[sorted.length - 1] ?? null,
    featuredText,
    timeline,
    busiestMonth,
  }
}

function sample<T>(arr: T[], n: number): T[] {
  if (arr.length <= n) return arr
  const out: T[] = []
  for (let i = 0; i < n; i++) out.push(arr[Math.round((i * (arr.length - 1)) / (n - 1))])
  return out
}
