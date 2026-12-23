import type { WrappedData } from './wrapped'
import { formatDate } from './format'

/** Gera um cartão vertical (1080×1920) da retrospectiva e baixa como PNG. */

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = w
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}

function drawHourglass(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  const gold = ctx.createLinearGradient(cx, cy - s, cx, cy + s)
  gold.addColorStop(0, '#fff2cf')
  gold.addColorStop(0.5, '#f2c879')
  gold.addColorStop(1, '#a87a2c')

  ctx.save()
  ctx.lineWidth = s * 0.035
  ctx.strokeStyle = gold
  ctx.lineCap = 'round'

  // placas
  ctx.beginPath()
  ctx.moveTo(cx - s * 0.62, cy - s)
  ctx.lineTo(cx + s * 0.62, cy - s)
  ctx.moveTo(cx - s * 0.62, cy + s)
  ctx.lineTo(cx + s * 0.62, cy + s)
  ctx.stroke()

  // vidro
  ctx.beginPath()
  ctx.moveTo(cx - s * 0.5, cy - s)
  ctx.bezierCurveTo(cx - s * 0.5, cy - s * 0.25, cx - s * 0.04, cy - s * 0.2, cx - s * 0.04, cy)
  ctx.bezierCurveTo(cx - s * 0.04, cy + s * 0.2, cx - s * 0.5, cy + s * 0.25, cx - s * 0.5, cy + s)
  ctx.moveTo(cx + s * 0.5, cy - s)
  ctx.bezierCurveTo(cx + s * 0.5, cy - s * 0.25, cx + s * 0.04, cy - s * 0.2, cx + s * 0.04, cy)
  ctx.bezierCurveTo(cx + s * 0.04, cy + s * 0.2, cx + s * 0.5, cy + s * 0.25, cx + s * 0.5, cy + s)
  ctx.stroke()

  // areia (embaixo)
  ctx.fillStyle = gold
  ctx.beginPath()
  ctx.moveTo(cx - s * 0.42, cy + s * 0.96)
  ctx.quadraticCurveTo(cx, cy + s * 0.45, cx + s * 0.42, cy + s * 0.96)
  ctx.closePath()
  ctx.fill()

  // filete de areia caindo
  ctx.lineWidth = s * 0.012
  ctx.setLineDash([s * 0.02, s * 0.03])
  ctx.beginPath()
  ctx.moveTo(cx, cy)
  ctx.lineTo(cx, cy + s * 0.6)
  ctx.stroke()
  ctx.restore()
}

export async function downloadShareCard(data: WrappedData): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load('700 72px Cinzel'),
      document.fonts.load('italic 48px "Cormorant Garamond"'),
      document.fonts.load('500 28px "IBM Plex Mono"'),
    ])
  } catch {
    /* fontes opcionais */
  }

  const W = 1080
  const H = 1920
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // fundo
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#16101c')
  bg.addColorStop(0.55, '#0b0a0f')
  bg.addColorStop(1, '#1a0f10')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  const glow = ctx.createRadialGradient(W / 2, 620, 40, W / 2, 620, 720)
  glow.addColorStop(0, 'rgba(242,200,121,0.28)')
  glow.addColorStop(1, 'rgba(242,200,121,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // poeira
  for (let i = 0; i < 140; i++) {
    const x = Math.random() * W
    const y = Math.random() * H
    const r = Math.random() * 2.2 + 0.4
    ctx.fillStyle = `rgba(242,200,121,${Math.random() * 0.5 + 0.1})`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // moldura
  ctx.strokeStyle = 'rgba(212,162,76,0.55)'
  ctx.lineWidth = 3
  ctx.strokeRect(54, 54, W - 108, H - 108)
  ctx.strokeStyle = 'rgba(212,162,76,0.25)'
  ctx.lineWidth = 1
  ctx.strokeRect(74, 74, W - 148, H - 148)

  ctx.textAlign = 'center'

  ctx.fillStyle = '#d4a24c'
  ctx.font = '500 28px "IBM Plex Mono", monospace'
  ctx.fillText('T I M E   G U A R D   ·   A R Q U I V O   D O   T E M P O', W / 2, 180)

  drawHourglass(ctx, W / 2, 620, 300)

  // título
  ctx.fillStyle = '#f2c879'
  ctx.font = '700 76px Cinzel, serif'
  const titleLines = wrapText(ctx, data.capsule.title, W - 240)
  titleLines.slice(0, 3).forEach((l, i) => ctx.fillText(l, W / 2, 1060 + i * 90))

  const afterTitle = 1060 + Math.min(titleLines.length, 3) * 90

  ctx.fillStyle = '#b9a97f'
  ctx.font = 'italic 44px "Cormorant Garamond", Georgia, serif'
  ctx.fillText(
    `Selado em ${formatDate(data.capsule.created_at)}`,
    W / 2,
    afterTitle + 20,
  )
  ctx.fillText(`Aberto em ${formatDate(data.capsule.unlock_at)}`, W / 2, afterTitle + 80)

  // números
  const stats: [string, string][] = [
    [String(data.daysSealed), 'dias de espera'],
    [String(data.members.length), 'guardiões'],
    [String(data.total), 'memórias'],
  ]
  const y0 = afterTitle + 220
  stats.forEach(([n, label], i) => {
    const x = W / 2 + (i - 1) * 310
    ctx.fillStyle = '#f2c879'
    ctx.font = '700 96px Cinzel, serif'
    ctx.fillText(n, x, y0)
    ctx.fillStyle = '#b9a97f'
    ctx.font = '500 26px "IBM Plex Mono", monospace'
    ctx.fillText(label.toUpperCase(), x, y0 + 52)
  })

  ctx.fillStyle = 'rgba(234,223,196,0.8)'
  ctx.font = 'italic 46px "Cormorant Garamond", Georgia, serif'
  ctx.fillText('O tempo guardou. Agora é de vocês.', W / 2, H - 190)

  const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, 'image/png'))
  if (!blob) return
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `time-guard-${data.capsule.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.png`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
