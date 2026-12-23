import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float, PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { HourglassModel } from './HourglassModel'
import { CinematicEffects, StudioEnvironment } from './Effects'
import { scrollState } from '@/lib/scrollState'
import { isTouchDevice } from '@/lib/quality'

/** Gerador pseudo-aleatório determinístico (a estante é sempre a mesma). */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const COVERS = ['#5b1a22', '#23382c', '#1b2340', '#6b3f12', '#2c2630', '#3b2a1a', '#173c57']

/** Geometrias e materiais únicos, reaproveitados pelos 18 livros (antes: 72 de cada). */
interface BookKit {
  cover: THREE.BoxGeometry
  pages: THREE.BoxGeometry
  spine: THREE.BoxGeometry
  ring: THREE.RingGeometry
  pagesMat: THREE.MeshStandardMaterial
  goldMat: THREE.MeshStandardMaterial
  goldRingMat: THREE.MeshStandardMaterial
  coverMats: Map<string, THREE.MeshStandardMaterial>
}

function makeKit(): BookKit {
  return {
    cover: new THREE.BoxGeometry(0.52, 0.74, 0.13),
    pages: new THREE.BoxGeometry(0.47, 0.68, 0.1),
    spine: new THREE.BoxGeometry(0.035, 0.75, 0.135),
    ring: new THREE.RingGeometry(0.07, 0.09, 24),
    pagesMat: new THREE.MeshStandardMaterial({ color: '#e6d8b4', roughness: 0.9 }),
    goldMat: new THREE.MeshStandardMaterial({ color: '#d4a24c', metalness: 1, roughness: 0.35 }),
    goldRingMat: new THREE.MeshStandardMaterial({ color: '#d4a24c', metalness: 1, roughness: 0.3 }),
    coverMats: new Map(COVERS.map((c) => [c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, metalness: 0.12 })])),
  }
}

function Book({
  kit,
  position,
  rotation,
  color,
  speed,
  scale,
}: {
  kit: BookKit
  position: [number, number, number]
  rotation: [number, number, number]
  color: string
  speed: number
  scale: number
}) {
  return (
    <Float speed={speed} rotationIntensity={0.7} floatIntensity={1.4}>
      <group position={position} rotation={rotation} scale={scale}>
        <mesh geometry={kit.cover} material={kit.coverMats.get(color)} />
        <mesh position={[0.03, 0, 0]} geometry={kit.pages} material={kit.pagesMat} />
        <mesh position={[-0.2, 0, 0.0]} geometry={kit.spine} material={kit.goldMat} />
        <mesh position={[0.02, 0.06, 0.067]} geometry={kit.ring} material={kit.goldRingMat} />
      </group>
    </Float>
  )
}

function Books({ count = 18 }: { count?: number }) {
  const kit = useMemo(makeKit, [])
  useEffect(
    () => () => {
      Object.values(kit).forEach((v) => {
        if (v instanceof Map) v.forEach((m) => m.dispose())
        else v.dispose()
      })
    },
    [kit],
  )
  const books = useMemo(() => {
    const rnd = mulberry32(2026)
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + rnd() * 0.4
      const radius = 2.6 + rnd() * 3.2
      return {
        position: [Math.cos(angle) * radius, (rnd() - 0.5) * 4.2, Math.sin(angle) * radius - 1.2] as [number, number, number],
        rotation: [rnd() * 0.8, rnd() * Math.PI * 2, rnd() * 0.8] as [number, number, number],
        color: COVERS[Math.floor(rnd() * COVERS.length)],
        speed: 0.6 + rnd() * 1.1,
        scale: 0.8 + rnd() * 0.9,
      }
    })
  }, [count])

  return (
    <>
      {books.map((b, i) => (
        <Book key={i} kit={kit} {...b} />
      ))}
    </>
  )
}

/** Poeira dourada flutuando pela sala. */
function Dust({ count = 420 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null)
  const positions = useMemo(() => {
    const rnd = mulberry32(77)
    const a = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      a[i * 3] = (rnd() - 0.5) * 14
      a[i * 3 + 1] = (rnd() - 0.5) * 9
      a[i * 3 + 2] = (rnd() - 0.5) * 12 - 1
    }
    return a
  }, [count])

  useFrame((state, delta) => {
    const pts = ref.current
    if (!pts) return
    const arr = pts.geometry.attributes.position.array as Float32Array
    const t = state.clock.elapsedTime
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 1] += delta * (0.05 + (i % 7) * 0.012)
      arr[i * 3] += Math.sin(t * 0.3 + i) * delta * 0.03
      if (arr[i * 3 + 1] > 4.5) arr[i * 3 + 1] = -4.5
    }
    pts.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={0.035}
        color="#f2c879"
        transparent
        opacity={0.7}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

function Rays() {
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  useFrame((state) => {
    if (mat.current) mat.current.opacity = 0.04 + Math.sin(state.clock.elapsedTime * 0.6) * 0.012
  })
  return (
    <mesh position={[0, 1.4, 0]}>
      <coneGeometry args={[2.6, 6.5, 32, 1, true]} />
      <meshBasicMaterial
        ref={mat}
        color="#ffb454"
        transparent
        opacity={0.045}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

/** Câmera: paralaxe com o mouse + "mergulho" conforme o scroll da landing. */
function Rig() {
  useFrame((state) => {
    const { camera, pointer } = state
    const sp = scrollState.progress
    const tz = THREE.MathUtils.lerp(6.4, 5.0, sp)
    const ty = THREE.MathUtils.lerp(0.5, 0.15, sp)
    camera.position.x += (pointer.x * 0.6 - camera.position.x) * 0.04
    camera.position.y += (ty + pointer.y * 0.4 - camera.position.y) * 0.04
    camera.position.z += (tz - camera.position.z) * 0.05
    camera.lookAt(0, 0, 0)
  })
  return null
}

/**
 * Ampulheta + luz principal. Em tela larga ela fica no terço direito (o texto do herói à esquerda);
 * em tela estreita sobe para a parte de cima (o texto fica embaixo). Tamanho: ~55% da altura da
 * tela, para o vidro e a areia caindo serem visíveis (antes ocupava ~85% e, ao rolar, estourava a tela).
 */
function HeroStage() {
  const group = useRef<THREE.Group>(null)
  const spot = useRef<THREE.SpotLight>(null)
  const size = useThree((s) => s.size)

  useFrame(({ camera }) => {
    const cam = camera as THREE.PerspectiveCamera
    const aspect = size.width / size.height
    const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    const wide = aspect > 1.3
    // Ampulheta grande (~85% da altura da tela). Ao rolar ela encolhe um pouco para não estourar a tela,
    // já que a câmera se aproxima.
    const shrink = THREE.MathUtils.lerp(1, 0.72, scrollState.progress * 6 > 1 ? 1 : scrollState.progress * 6)
    const x = wide ? visH * aspect * 0.27 : 0
    const y = wide ? -0.05 : visH * 0.15
    const scale = (wide ? 1.25 : 0.95) * shrink
    if (group.current) {
      group.current.position.set(x, y, 0)
      group.current.scale.setScalar(scale)
    }
    if (spot.current) {
      spot.current.position.set(x, 6 + y, 2)
      spot.current.target.position.set(x, y, 0)
      spot.current.target.updateMatrixWorld()
    }
  })

  return (
    <>
      <spotLight ref={spot} position={[0, 6, 2]} angle={0.5} penumbra={1} intensity={60} color="#ffcf8a" />
      <group ref={group}>
        <HourglassModel />
        <Rays />
      </group>
    </>
  )
}

/** Renderiza enquanto a aba está visível. A cena agora fica viva na página inteira (as seções são translúcidas). */
function useSceneActive() {
  const [active, setActive] = useState(true)
  useEffect(() => {
    const check = () => setActive(!document.hidden)
    check()
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [])
  return active
}

export default function LibraryScene() {
  const touch = useMemo(() => isTouchDevice(), [])
  const [dpr, setDpr] = useState(touch ? 1 : 1.25)
  const active = useSceneActive()

  return (
    <Canvas
      dpr={dpr}
      frameloop={active ? 'always' : 'never'}
      camera={{ position: [0, 0.5, 6.4], fov: 38 }}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        // Se o navegador perder o contexto WebGL (comum em celular), a cena NÃO troca de ampulheta:
        // o preventDefault faz o three.js restaurar o contexto sozinho assim que o navegador devolver.
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault()
          console.warn('[Time Guard] contexto WebGL perdido; aguardando restauração.')
        })
        gl.localClippingEnabled = true
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.1
      }}
    >
      {/* Se o aparelho não acompanha, baixa a resolução aos poucos (e sobe de volta se sobrar fôlego) */}
      <PerformanceMonitor
        flipflops={3}
        onDecline={() => setDpr((d) => Math.max(0.75, d - 0.25))}
        onIncline={() => setDpr((d) => Math.min(touch ? 1 : 1.25, d + 0.25))}
        onFallback={() => setDpr(0.75)}
      />
      <color attach="background" args={['#0b0a0f']} />
      <fog attach="fog" args={['#0b0a0f', 7, 17]} />

      <ambientLight intensity={0.22} />
      <directionalLight position={[-3, 2, -3]} intensity={1.3} color="#6fd3d9" />

      <StudioEnvironment />
      <Rig />

      <HeroStage />
      <Books count={touch ? 10 : 18} />
      <Dust count={touch ? 220 : 420} />

      <CinematicEffects light={touch} />
    </Canvas>
  )
}
