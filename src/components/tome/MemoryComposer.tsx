import { useEffect, useMemo, useState, type DragEvent, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { addItem, friendlyError } from '@/lib/api'
import { acceptFor, LIMITS, prettySize, validateFile } from '@/lib/media'
import { KindGlyph } from '@/lib/emblems'
import { KIND_LABEL } from '@/lib/format'
import { playSound } from '@/lib/audio'
import { fetchLinkPreview, parseHttpUrl, providerName, readAudioTags, titleFromFileName, type MusicPreview } from '@/lib/music'
import type { ItemKind } from '@/lib/types'
import { Button } from '@/components/ui/Button'
import MusicCard from '@/components/ui/MusicCard'

const KINDS: ItemKind[] = ['text', 'photo', 'video', 'audio', 'music']

const HINTS: Record<ItemKind, string> = {
  text: 'Uma carta para o futuro, uma piada interna, um pedido.',
  photo: `Arraste uma foto até aqui, ou clique para escolher (até ${LIMITS.photoMB} MB).`,
  video: `Um trecho curto vale mais que um filme inteiro (até ${LIMITS.videoMB} MB).`,
  audio: `Grave ou escolha um áudio (até ${LIMITS.audioMB} MB).`,
  music: 'Envie o arquivo ou cole um link do Spotify, YouTube, etc.',
}

interface Props {
  capsuleId: string
  userId: string
  remaining: number
  onAdded: () => void
}

export default function MemoryComposer({ capsuleId, userId, remaining, onAdded }: Props) {
  const [kind, setKind] = useState<ItemKind>('text')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [url, setUrl] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [drag, setDrag] = useState(false)
  const [musicPrev, setMusicPrev] = useState<MusicPreview | null>(null)
  const [musicLoading, setMusicLoading] = useState(false)

  const preview = useMemo(
    () => (file && file.type.startsWith('image/') ? URL.createObjectURL(file) : null),
    [file],
  )
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  // Prévia da música: busca nome e capa do link (Spotify, YouTube…) ou lê as tags do arquivo
  useEffect(() => {
    setMusicPrev(null)
    if (kind !== 'music') return
    const ctrl = new AbortController()
    let alive = true

    if (file) {
      setMusicLoading(true)
      void readAudioTags(file).then((p) => {
        if (!alive) return
        setMusicPrev(p)
        setMusicLoading(false)
      })
    } else if (parseHttpUrl(url)) {
      setMusicLoading(true)
      const t = window.setTimeout(() => {
        void fetchLinkPreview(url, ctrl.signal).then((p) => {
          if (!alive) return
          setMusicPrev(p)
          setMusicLoading(false)
        })
      }, 500)
      return () => {
        alive = false
        window.clearTimeout(t)
        ctrl.abort()
      }
    } else {
      setMusicLoading(false)
    }
    return () => {
      alive = false
      ctrl.abort()
    }
  }, [kind, url, file])

  const musicTitle =
    title.trim() || musicPrev?.title || (file ? titleFromFileName(file.name) : providerName(url) ? `Música no ${providerName(url)}` : 'Música')
  const musicSubtitle = [musicPrev?.artist, file ? prettySize(file.size) : (musicPrev?.provider ?? providerName(url))]
    .filter(Boolean)
    .join(' · ')

  const pickFile = (f: File | undefined | null) => {
    if (!f) return
    const problem = validateFile(kind, f)
    if (problem) {
      setError(problem)
      return
    }
    setError(null)
    setFile(f)
  }

  const reset = () => {
    setTitle('')
    setBody('')
    setUrl('')
    setFile(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (kind === 'text' && !body.trim()) return setError('Escreva algo antes de lacrar a página.')
    if (kind !== 'text' && kind !== 'music' && !file) return setError('Escolha um arquivo.')
    if (kind === 'music' && !file && !/^https?:\/\//i.test(url.trim())) {
      return setError('Envie um arquivo ou cole um link que comece com https://')
    }

    setBusy(true)
    try {
      await addItem({
        capsuleId,
        userId,
        kind,
        title: kind === 'music' ? title.trim() || musicPrev?.title || (file ? titleFromFileName(file.name) : '') : title,
        body: kind === 'text' ? body : undefined,
        externalUrl: kind === 'music' && !file ? url : undefined,
        file,
        meta:
          kind === 'music'
            ? { artist: musicPrev?.artist ?? null, cover: musicPrev?.cover ?? null, provider: musicPrev?.provider ?? (file ? null : providerName(url)) }
            : null,
      })
      playSound('seal')
      reset()
      onAdded()
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  const onDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault()
    setDrag(false)
    pickFile(e.dataTransfer.files?.[0])
  }

  if (remaining <= 0) {
    return (
      <div className="panel p-8 text-center">
        <p className="font-serif text-xl text-parchment-dim">
          Você atingiu o limite de {LIMITS.perPerson} memórias neste tomo. Cada página é preciosa: escolha bem.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="panel p-6 md:p-8">
      <div className="mb-6 flex items-end justify-between">
        <h2 className="text-xl text-parchment">Inscrever uma página</h2>
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-parchment-deep">{remaining} restantes</span>
      </div>

      <div role="tablist" className="mb-6 grid grid-cols-5 gap-2">
        {KINDS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={kind === k}
            onClick={() => {
              setKind(k)
              setFile(null)
              setError(null)
            }}
            className={`flex flex-col items-center gap-1.5 rounded-sm border px-1 py-3 transition ${
              kind === k ? 'border-gold bg-gold/10 text-gold-light' : 'border-white/10 text-parchment-dim hover:border-gold/40'
            }`}
          >
            <KindGlyph kind={k} className="h-6 w-6" />
            <span className="font-mono text-[9px] uppercase tracking-[0.15em]">{KIND_LABEL[k]}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={kind}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.22 }}
          className="space-y-5"
        >
          <p className="font-serif text-lg italic text-parchment-dim">{HINTS[kind]}</p>

          {kind === 'text' ? (
            <textarea
              className="field min-h-[170px] resize-y font-serif italic"
              maxLength={LIMITS.textChars}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Querido eu do futuro…"
            />
          ) : (
            <>
              <label
                onDragOver={(e) => {
                  e.preventDefault()
                  setDrag(true)
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={onDrop}
                className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-sm border border-dashed px-4 py-9 text-center transition ${
                  drag ? 'border-gold bg-gold/10' : 'border-gold/30 hover:border-gold/60'
                }`}
              >
                <input
                  type="file"
                  className="sr-only"
                  accept={acceptFor(kind)}
                  onChange={(e) => pickFile(e.target.files?.[0])}
                />
                {preview ? (
                  <img src={preview} alt="Pré-visualização" className="max-h-48 rounded-sm" />
                ) : (
                  <KindGlyph kind={kind} className="h-10 w-10 text-gold/70" />
                )}
                <span className="text-lg text-parchment-dim">
                  {file ? `${file.name} · ${prettySize(file.size)}` : 'Soltar o arquivo aqui'}
                </span>
              </label>

              {kind === 'music' && !file && (
                <input
                  className="field"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://open.spotify.com/…"
                />
              )}

              {kind === 'music' && (file || parseHttpUrl(url)) && (
                <div>
                  <p className="label !mb-2">Prévia</p>
                  <MusicCard title={musicTitle} subtitle={musicSubtitle || null} cover={musicPrev?.cover} loading={musicLoading} />
                </div>
              )}

              <input
                className="field"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={kind === 'music' ? 'Nome da música (opcional, buscamos pelo link)' : 'Um título (opcional)'}
              />
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {error && <p className="mt-5 text-base text-[#e9a3a0]">{error}</p>}

      <div className="mt-7 flex justify-end">
        <Button type="submit" disabled={busy}>
          {busy ? 'Inscrevendo…' : 'Lacrar esta página'}
        </Button>
      </div>
    </form>
  )
}
