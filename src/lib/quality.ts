export type Quality = 'high' | 'low'

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** WebGL disponível E com aceleração de GPU (SwiftShader/llvmpipe = por software, lento demais para o 3D). */
function hasHardwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    if (!gl) return false
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
    // libera o contexto de teste: em celular cada contexto a mais pesa e pode derrubar o da cena
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return !/swiftshader|llvmpipe|software|basic render/i.test(renderer)
  } catch {
    return false
  }
}

/**
 * Decide automaticamente entre o modo cinematográfico completo (3D + pós-processamento)
 * e o modo leve (SVG + canvas 2D). O usuário pode forçar um dos dois na barra superior.
 */
export function detectQuality(): Quality {
  if (typeof window === 'undefined') return 'low'
  const nav = navigator as Navigator & {
    deviceMemory?: number
    connection?: { saveData?: boolean }
  }
  // Só cai no modo leve em casos claros. Largura da janela, 4 GB de RAM ou 4 núcleos NÃO bastam
  // mais: antes isso derrubava celulares e janelas estreitas para o modo leve, e a decisão
  // mudava de uma visita para outra (ex.: ao recarregar depois do login).
  const veryLowMem = (nav.deviceMemory ?? 8) <= 2
  const veryLowCpu = (navigator.hardwareConcurrency ?? 8) <= 2
  const saveData = nav.connection?.saveData === true
  if (prefersReducedMotion() || veryLowMem || veryLowCpu || saveData) return 'low'
  return hasHardwareWebGL() ? 'high' : 'low'
}

/** Celular/tablet: a cena 3D abre mais leve (menos resolução e menos partículas). */
export function isTouchDevice(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(pointer: coarse)').matches
}

let autoCache: Quality | null = null
/** Detecção automática, só calculada se alguém pedir (o padrão do app é o Cinema fixo). */
export function getAutoQuality(): Quality {
  if (!autoCache) autoCache = detectQuality()
  return autoCache
}

/** Só checa se existe WebGL (sem julgar a GPU). Libera o contexto de teste logo em seguida. */
function checkWebGL(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

export const webglAvailable: boolean = checkWebGL()
