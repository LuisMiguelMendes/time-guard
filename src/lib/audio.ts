import { useApp } from '@/store/useApp'

/**
 * Áudio 100% procedural (Web Audio API): nenhum arquivo de som para baixar.
 * Todos os efeitos respeitam o botão "Som" da barra superior.
 */

export type Sound = 'page' | 'seal' | 'break' | 'chime' | 'tick' | 'sand'

let ctx: AudioContext | null = null
let master: GainNode | null = null
let ambient: { stop: () => void } | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
    master = ctx.createGain()
    master.gain.value = 0.85
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function noiseSource(c: AudioContext, seconds: number): AudioBufferSourceNode {
  const len = Math.floor(c.sampleRate * seconds)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
  const src = c.createBufferSource()
  src.buffer = buf
  return src
}

function envelope(g: GainNode, t0: number, attack: number, decay: number, peak: number) {
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay)
}

function tone(
  c: AudioContext,
  type: OscillatorType,
  f0: number,
  f1: number,
  t0: number,
  dur: number,
  peak: number,
) {
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(f0, t0)
  o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t0 + dur)
  envelope(g, t0, 0.01, dur, peak)
  o.connect(g)
  g.connect(master!)
  o.start(t0)
  o.stop(t0 + dur + 0.05)
}

function noiseBurst(
  c: AudioContext,
  t0: number,
  dur: number,
  peak: number,
  filterType: BiquadFilterType,
  f0: number,
  f1: number,
) {
  const src = noiseSource(c, dur + 0.1)
  const filt = c.createBiquadFilter()
  const g = c.createGain()
  filt.type = filterType
  filt.frequency.setValueAtTime(f0, t0)
  filt.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), t0 + dur)
  envelope(g, t0, 0.005, dur, peak)
  src.connect(filt)
  filt.connect(g)
  g.connect(master!)
  src.start(t0)
  src.stop(t0 + dur + 0.1)
}

export function playSound(name: Sound) {
  if (!useApp.getState().soundOn) return
  const c = getCtx()
  if (!c || !master) return
  const t = c.currentTime

  switch (name) {
    case 'page':
      noiseBurst(c, t, 0.28, 0.12, 'bandpass', 2400, 700)
      break
    case 'tick':
      tone(c, 'square', 1500, 900, t, 0.03, 0.03)
      break
    case 'sand':
      noiseBurst(c, t, 0.9, 0.05, 'highpass', 3500, 6000)
      break
    case 'seal':
      tone(c, 'sine', 120, 38, t, 0.5, 0.5)
      noiseBurst(c, t, 0.18, 0.18, 'lowpass', 900, 200)
      tone(c, 'triangle', 330, 220, t + 0.05, 0.25, 0.08)
      break
    case 'chime': {
      const notes = [440, 659.25, 880, 1318.5]
      notes.forEach((f, i) => tone(c, 'sine', f, f * 0.998, t + i * 0.16, 2.2, 0.12 - i * 0.015))
      break
    }
    case 'break':
      noiseBurst(c, t, 0.7, 0.35, 'highpass', 400, 5000)
      tone(c, 'triangle', 700, 70, t, 0.35, 0.25)
      tone(c, 'sine', 90, 30, t, 0.9, 0.5)
      ;[523.25, 783.99, 1046.5].forEach((f, i) => tone(c, 'sine', f, f, t + 0.45 + i * 0.12, 2.6, 0.1))
      break
  }
}

export function startAmbient() {
  const c = getCtx()
  if (!c || !master || ambient) return

  const out = c.createGain()
  out.gain.value = 0
  out.gain.linearRampToValueAtTime(0.05, c.currentTime + 3)
  out.connect(master)

  const filt = c.createBiquadFilter()
  filt.type = 'lowpass'
  filt.frequency.value = 380
  filt.connect(out)

  const freqs = [55, 82.41, 110.3, 164.9]
  const oscs = freqs.map((f, i) => {
    const o = c.createOscillator()
    o.type = i % 2 ? 'sine' : 'sawtooth'
    o.frequency.value = f * (1 + (i - 1.5) * 0.002)
    const g = c.createGain()
    g.gain.value = i % 2 ? 0.5 : 0.22
    o.connect(g)
    g.connect(filt)
    o.start()
    return o
  })

  const lfo = c.createOscillator()
  lfo.frequency.value = 0.07
  const lfoGain = c.createGain()
  lfoGain.gain.value = 160
  lfo.connect(lfoGain)
  lfoGain.connect(filt.frequency)
  lfo.start()

  ambient = {
    stop() {
      const now = c.currentTime
      out.gain.cancelScheduledValues(now)
      out.gain.setValueAtTime(out.gain.value, now)
      out.gain.linearRampToValueAtTime(0, now + 1.2)
      window.setTimeout(() => {
        oscs.forEach((o) => o.stop())
        lfo.stop()
        out.disconnect()
      }, 1400)
      ambient = null
    },
  }
}

export function stopAmbient() {
  ambient?.stop()
}
