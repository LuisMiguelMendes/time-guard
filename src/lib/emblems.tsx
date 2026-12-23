import type { ItemKind } from './types'

export const COVERS: Record<string, { label: string; from: string; to: string; accent: string }> = {
  bordo: { label: 'Bordô', from: '#6a1f28', to: '#2a0a10', accent: '#e0b25c' },
  musgo: { label: 'Musgo', from: '#2a4434', to: '#0f1a14', accent: '#dcbc6c' },
  noite: { label: 'Noite', from: '#222c52', to: '#090d1f', accent: '#a6dde4' },
  ambar: { label: 'Âmbar', from: '#7a4915', to: '#2b1705', accent: '#f6d08a' },
  obsidiana: { label: 'Obsidiana', from: '#2e2a35', to: '#0b0a0e', accent: '#cdb982' },
  safira: { label: 'Safira', from: '#173c57', to: '#071522', accent: '#e6c476' },
}

export const COVER_KEYS = Object.keys(COVERS)

export function coverOf(key: string) {
  return COVERS[key] ?? COVERS.bordo
}

const EMBLEM_PATHS: Record<string, { label: string; d: string[] }> = {
  hourglass: {
    label: 'Ampulheta',
    d: ['M14 8h20M14 40h20', 'M16 8c0 10 8 12 8 16s-8 6-8 16M32 8c0 10-8 12-8 16s8 6 8 16', 'M19 38c3-3 7-3 10 0'],
  },
  key: {
    label: 'Chave',
    d: ['M30 8a10 10 0 1 1 0 20 10 10 0 0 1 0-20z', 'M23 25L8 40', 'M13 35l4 4M18 30l4 4'],
  },
  rose: {
    label: 'Rosa',
    d: [
      'M24 10c-6 0-10 4-10 9s4 9 10 9 10-4 10-9-4-9-10-9z',
      'M24 16c-3 0-5 2-5 4s2 4 5 4 5-2 5-4-2-4-5-4z',
      'M24 28v14',
      'M24 36c-4-1-7-3-8-6M24 38c4-1 7-3 8-6',
    ],
  },
  compass: {
    label: 'Bússola',
    d: ['M24 6a18 18 0 1 0 0 36 18 18 0 0 0 0-36z', 'M24 12l4 12-4 12-4-12z', 'M12 24l12-4 12 4-12 4z'],
  },
  quill: {
    label: 'Pena',
    d: ['M40 8C26 10 16 20 14 34l-5 7 7-5c14-2 24-12 24-28z', 'M14 34L30 18'],
  },
  moon: {
    label: 'Lua',
    d: ['M32 8a17 17 0 1 0 8 28A14 14 0 0 1 32 8z', 'M36 14l1 3 3 1-3 1-1 3-1-3-3-1 3-1z'],
  },
  crow: {
    label: 'Corvo',
    d: ['M6 30c7-1 11-8 15-15 4 5 4 9 2 13 7 0 13 5 17 11-8 0-13-2-17-5-4 7-10 9-17 7z', 'M30 20l6-3-5 5'],
  },
  star: {
    label: 'Estrela',
    d: ['M24 5l5.5 12.5L43 19l-10 9 3 14-12-7-12 7 3-14-10-9 13.5-1.5z'],
  },
}

export const EMBLEM_KEYS = Object.keys(EMBLEM_PATHS)

export function emblemLabel(key: string) {
  return (EMBLEM_PATHS[key] ?? EMBLEM_PATHS.hourglass).label
}

export function Emblem({
  name,
  className,
  strokeWidth = 1.6,
}: {
  name: string
  className?: string
  strokeWidth?: number
}) {
  const e = EMBLEM_PATHS[name] ?? EMBLEM_PATHS.hourglass
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {e.d.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  )
}

const KIND_PATHS: Record<ItemKind, string[]> = {
  text: ['M38 6C26 8 16 18 14 32l-5 7 7-5c14-2 24-12 22-28z', 'M14 32L28 18'],
  photo: ['M6 12h36v26H6z', 'M6 32l10-9 9 8 6-5 11 9', 'M32 20a3 3 0 1 0 0-.1z'],
  video: ['M6 14h28v20H6z', 'M34 22l9-6v16l-9-6', 'M12 8l4 6M22 8l-3 6'],
  audio: ['M10 18v12M17 12v24M24 16v16M31 10v28M38 18v12'],
  music: ['M18 36V12l22-4v24', 'M18 36a5 5 0 1 1-5-5 5 5 0 0 1 5 5z', 'M40 32a5 5 0 1 1-5-5 5 5 0 0 1 5 5z'],
}

export function KindGlyph({ kind, className }: { kind: ItemKind; className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {KIND_PATHS[kind].map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  )
}
