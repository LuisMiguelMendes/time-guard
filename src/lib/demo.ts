import type { Capsule, Item, ItemKind, Member } from './types'
import { buildWrapped, type WrappedData } from './wrapped'
import { DEMO_MEDIA } from './demoConfig'

/**
 * Dados fictícios para a rota /demo: dá para ver a cerimônia de abertura
 * e a retrospectiva sem configurar o Supabase.
 */

const PEOPLE = [
  { id: 'u1', name: 'Marina Albuquerque' },
  { id: 'u2', name: 'Davi Monteiro' },
  { id: 'u3', name: 'Luiza Prado' },
  { id: 'u4', name: 'Caio Ferraz' },
  { id: 'u5', name: 'Bia Tavares' },
]

export const demoCapsule: Capsule = {
  id: 'demo',
  owner_id: 'u1',
  title: 'Os Últimos Dias da República',
  description: 'A casa da Rua do Sol, o último verão antes de todo mundo se espalhar.',
  emblem: 'hourglass',
  cover: 'bordo',
  invite_code: 'demo',
  seal_at: '2022-12-31T23:59:00-03:00',
  unlock_at: '2026-11-22T12:00:00-03:00',
  unlock_notified_at: null,
  created_at: '2022-11-05T20:14:00-03:00',
}

/** Foto de perfil fictícia (gradiente + inicial), só para mostrar as fotos na demonstração. */
function demoAvatar(i: number, name: string): string {
  const hues = [28, 205, 150, 345, 262]
  const h = hues[i % hues.length]
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='hsl(${h},60%,58%)'/><stop offset='1' stop-color='hsl(${h + 40},55%,24%)'/></linearGradient></defs><rect width='120' height='120' fill='url(#g)'/><circle cx='60' cy='46' r='20' fill='rgba(255,255,255,.85)'/><path d='M20 120c4-28 22-40 40-40s36 12 40 40z' fill='rgba(255,255,255,.85)'/><text x='60' y='112' text-anchor='middle' font-family='Georgia,serif' font-size='0'>${name[0]}</text></svg>`
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
}

/** Capa de álbum fictícia para a prévia de música. */
function albumArt(): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#f2c879'/><stop offset='1' stop-color='#4a2a0c'/></linearGradient></defs><rect width='200' height='200' fill='url(#g)'/><circle cx='100' cy='100' r='62' fill='#16131d'/><circle cx='100' cy='100' r='22' fill='#d4a24c'/><circle cx='100' cy='100' r='4' fill='#16131d'/></svg>`
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
}

const demoMembers: Member[] = PEOPLE.map((p, i) => ({
  capsule_id: 'demo',
  user_id: p.id,
  role: i === 0 ? 'owner' : 'guardian',
  joined_at: '2022-11-06T10:00:00-03:00',
    profile: {
    id: p.id,
    display_name: p.name,
    // /demo/avatares via demoConfig; sem config, 3 avatares gerados e 2 só com a inicial
    avatar_url: DEMO_MEDIA.avatars.length ? (DEMO_MEDIA.avatars[i] ?? null) : i < 3 ? demoAvatar(i, p.name) : null,
  },
}))

const POLAROIDS: [string, string][] = [
  ['Churrasco na laje', 'Churrasco na laje'],
  ['A noite do apagão', 'A noite do apagão'],
  ['Trilha da Serra', 'Trilha da Serra'],
  ['Aniversário do Caio', 'Aniversário do Caio'],
  ['Madrugada de estudo', 'Madrugada de estudo'],
  ['Última foto da turma', 'Última foto da turma'],
  ['Praia de inverno', 'Praia de inverno'],
  ['Mudança de casa', 'Mudança de casa'],
]

function polaroid(seed: number, caption: string): string {
  const hues: [number, number][] = [
    [28, 8],
    [205, 262],
    [150, 190],
    [345, 20],
    [45, 15],
    [262, 322],
  ]
  const [a, b] = hues[seed % hues.length]
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 600'>
<defs>
<linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='hsl(${a},65%,56%)'/><stop offset='1' stop-color='hsl(${b},60%,22%)'/></linearGradient>
<radialGradient id='s' cx='.7' cy='.28' r='.5'><stop offset='0' stop-color='white' stop-opacity='.85'/><stop offset='1' stop-color='white' stop-opacity='0'/></radialGradient>
</defs>
<rect width='600' height='600' fill='url(#g)'/><rect width='600' height='600' fill='url(#s)'/>
<path d='M0 430 Q150 360 300 420 T600 400 V600 H0Z' fill='rgba(0,0,0,.35)'/>
<path d='M0 500 Q200 440 380 490 T600 470 V600 H0Z' fill='rgba(0,0,0,.45)'/>
<text x='300' y='562' font-family='Georgia,serif' font-style='italic' font-size='34' fill='rgba(255,255,255,.9)' text-anchor='middle'>${caption}</text>
</svg>`
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
}

const MESSAGES: [string, string][] = [
  ['u1', 'Se você está lendo isso, é porque a gente sobreviveu ao TCC, aos boletos e à geladeira vazia. Estou muito orgulhosa de nós.'],
  ['u2', 'Aposto que o Caio ainda não devolveu meu carregador. Caio, se estiver lendo: devolve.'],
  ['u3', 'Hoje choveu, a luz caiu e a gente jogou baralho à luz de vela. Quero lembrar disso para sempre, mesmo que eu esqueça o nome do jogo.'],
  ['u4', 'Prometo que em 2026 eu vou ter aprendido a cozinhar outra coisa além de macarrão.'],
  ['u5', 'Que a gente continue marcando de se ver "semana que vem". Mesmo que demore quatro anos.'],
  ['u1', 'Lembrem: a casa era pequena, mas nunca coube tanta gente feliz.'],
  ['u2', 'Se alguém ficou rico, o jantar é por sua conta.'],
  ['u3', 'Escrevi esta mensagem às três da manhã, ouvindo vocês rirem na sala. Não troco isso por nada.'],
]

// Mistura de tipos pensada para a retrospectiva ter foto, vídeo, música e áudio de verdade
const KIND_CYCLE: ItemKind[] = ['photo', 'text', 'photo', 'video', 'photo', 'text', 'music', 'photo', 'audio', 'text', 'music', 'photo']

export const demoItems: Item[] = (() => {
  const items: Item[] = []
  const start = new Date('2022-11-07T12:00:00-03:00').getTime()
  let msg = 0
  let pol = 0
  let mus = 0
  let aud = 0
  let vid = 0
  for (let i = 0; i < 26; i++) {
    const kind = KIND_CYCLE[i % KIND_CYCLE.length]
    const author = PEOPLE[(i * 3 + 1) % PEOPLE.length].id
    const created = new Date(start + i * 1000 * 60 * 60 * 31 + (i % 5) * 1000 * 60 * 47).toISOString()
    const base: Item = {
      id: `demo-${i}`,
      capsule_id: 'demo',
      author_id: author,
      kind,
      title: null,
      body: null,
      storage_path: null,
      external_url: null,
      mime: null,
      size_bytes: null,
      created_at: created,
    }
    if (kind === 'text') {
      const m = MESSAGES[msg % MESSAGES.length]
      msg++
      items.push({ ...base, author_id: m[0], body: m[1] })
    } else if (kind === 'photo') {
      const real = DEMO_MEDIA.photos
      if (real.length) {
        const ph = real[pol % real.length]
        items.push({ ...base, title: ph.title, demo_url: ph.src })
      } else {
        const [title, caption] = POLAROIDS[pol % POLAROIDS.length]
        items.push({ ...base, title, demo_url: polaroid(pol, caption) })
      }
      pol++
    } else if (kind === 'music') {
      const real = DEMO_MEDIA.musics
      if (real.length) {
        const m = real[mus % real.length]
        items.push({
          ...base,
          title: m.title,
          // arquivo local toca no player; link externo vira o cartão "Ouvir ↗"
          external_url: m.src ? null : (m.link ?? 'https://example.com'),
          demo_url: m.src,
          meta: { artist: m.artist, cover: m.cover ?? albumArt(), provider: m.provider ?? null },
        })
      } else {
        items.push({
          ...base,
          title: 'A nossa música do verão',
          external_url: 'https://example.com',
          meta: { artist: 'Banda Fictícia', cover: albumArt(), provider: 'Spotify' },
        })
      }
      mus++
    } else if (kind === 'audio') {
      const real = DEMO_MEDIA.audios
      const a = real.length ? real[aud % real.length] : null
      items.push({ ...base, title: a?.title ?? 'Áudio do grupo, 3h da manhã', demo_url: a?.src })
      aud++
    } else {
      const real = DEMO_MEDIA.videos
      const v = real.length ? real[vid % real.length] : null
      items.push({ ...base, title: v?.title ?? 'Brinde na laje', demo_url: v?.src })
      vid++
    }
  }
  return items
})()

export const demoWrapped: WrappedData = buildWrapped(demoCapsule, demoMembers, demoItems)
