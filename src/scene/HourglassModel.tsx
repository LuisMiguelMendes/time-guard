import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export const HG = 1.2 // meia-altura do vidro

/** Raio do vidro da ampulheta na altura y. */
export function glassRadius(y: number): number {
  const t = Math.min(1, Math.abs(y) / HG)
  const neck = 0.06
  const max = 0.68
  const bulb = neck + (max - neck) * Math.sin(Math.min(1, t / 0.78) * (Math.PI / 2))
  const cap = t > 0.78 ? 1 - 0.28 * Math.pow((t - 0.78) / 0.22, 2) : 1
  return bulb * cap
}

function makeProfile(scale: number, y0 = -HG, y1 = HG, steps = 60): THREE.Vector2[] {
  const pts: THREE.Vector2[] = []
  for (let i = 0; i <= steps; i++) {
    const y = y0 + ((y1 - y0) * i) / steps
    pts.push(new THREE.Vector2(Math.max(0.001, glassRadius(y) * scale), y))
  }
  return pts
}

const STREAM = 180

const goldMaterial = {
  color: '#c9973f',
  metalness: 1,
  roughness: 0.3,
  envMapIntensity: 1.3,
}

interface Props {
  /** 0..1. Se ausente, a areia corre em loop. */
  progress?: number
  loopSeconds?: number
  spin?: boolean
}

export function HourglassModel({ progress, loopSeconds = 40, spin = true }: Props) {
  const group = useRef<THREE.Group>(null)
  const topSand = useRef<THREE.Mesh>(null)
  const botSand = useRef<THREE.Mesh>(null)
  const topCap = useRef<THREE.Mesh>(null)
  const botCap = useRef<THREE.Mesh>(null)
  const stream = useRef<THREE.Points>(null)

  const glassProfile = useMemo(() => makeProfile(1), [])
  const sandProfile = useMemo(() => makeProfile(0.9, -1.12, 1.12), [])

  // Planos de corte: a areia é o mesmo "vidro" recortado no nível atual
  const topPlanes = useMemo(
    () => [
      new THREE.Plane(new THREE.Vector3(0, -1, 0), 1),
      new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.09),
    ],
    [],
  )
  const botPlanes = useMemo(() => [new THREE.Plane(new THREE.Vector3(0, -1, 0), -1)], [])

  const streamPositions = useMemo(() => new Float32Array(STREAM * 3), [])
  const seeds = useMemo(() => Array.from({ length: STREAM }, () => Math.random()), [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const p = progress ?? (t % loopSeconds) / loopSeconds

    const topLevel = THREE.MathUtils.lerp(0.95, 0.1, p)
    const botLevel = THREE.MathUtils.lerp(-1.1, -0.3, p)
    topPlanes[0].constant = topLevel
    botPlanes[0].constant = botLevel

    const topVisible = p < 0.985
    const botVisible = p > 0.004

    if (topSand.current) topSand.current.visible = topVisible
    if (topCap.current) {
      topCap.current.visible = topVisible
      topCap.current.position.y = topLevel
      topCap.current.scale.setScalar(glassRadius(topLevel) * 0.9)
    }
    if (botSand.current) botSand.current.visible = botVisible
    if (botCap.current) {
      botCap.current.visible = botVisible
      botCap.current.position.y = botLevel
      botCap.current.scale.setScalar(glassRadius(botLevel) * 0.9)
    }

    if (stream.current) {
      const flowing = p > 0.004 && p < 0.985
      stream.current.visible = flowing
      if (flowing) {
        for (let i = 0; i < STREAM; i++) {
          const phase = (seeds[i] + t * 0.85) % 1
          const y = 0.1 + (botLevel - 0.1) * Math.pow(phase, 1.7)
          const spread = 0.012 + phase * 0.02
          streamPositions[i * 3] = (Math.sin(seeds[i] * 91 + t) * spread)
          streamPositions[i * 3 + 1] = y
          streamPositions[i * 3 + 2] = (Math.cos(seeds[i] * 57 + t) * spread)
        }
        stream.current.geometry.attributes.position.needsUpdate = true
      }
    }

    if (group.current && spin) {
      group.current.rotation.y = t * 0.18
      group.current.rotation.z = Math.sin(t * 0.4) * 0.018
    }
  })

  const sandProps = {
    color: '#e6b05a',
    emissive: '#a8681a',
    emissiveIntensity: 0.55,
    roughness: 0.85,
    side: THREE.DoubleSide,
  } as const

  return (
    <group ref={group}>
      {/* Moldura de ouro */}
      <mesh position={[0, 1.29, 0]}>
        <cylinderGeometry args={[0.92, 0.98, 0.14, 64]} />
        <meshStandardMaterial {...goldMaterial} />
      </mesh>
      <mesh position={[0, -1.29, 0]}>
        <cylinderGeometry args={[0.98, 0.92, 0.14, 64]} />
        <meshStandardMaterial {...goldMaterial} />
      </mesh>
      <mesh position={[0, 1.37, 0]}>
        <cylinderGeometry args={[0.7, 0.92, 0.06, 64]} />
        <meshStandardMaterial {...goldMaterial} />
      </mesh>
      <mesh position={[0, -1.37, 0]}>
        <cylinderGeometry args={[0.92, 0.7, 0.06, 64]} />
        <meshStandardMaterial {...goldMaterial} />
      </mesh>
      {[1.2, -1.2].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.64, 0.022, 12, 72]} />
          <meshStandardMaterial {...goldMaterial} />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 2 + Math.PI / 4
        return (
          <group key={i} position={[Math.cos(a) * 0.82, 0, Math.sin(a) * 0.82]}>
            <mesh>
              <cylinderGeometry args={[0.032, 0.032, 2.56, 16]} />
              <meshStandardMaterial {...goldMaterial} />
            </mesh>
            <mesh position={[0, 1.3, 0]}>
              <sphereGeometry args={[0.065, 16, 16]} />
              <meshStandardMaterial {...goldMaterial} />
            </mesh>
            <mesh position={[0, -1.3, 0]}>
              <sphereGeometry args={[0.065, 16, 16]} />
              <meshStandardMaterial {...goldMaterial} />
            </mesh>
          </group>
        )
      })}

      {/* Areia de cima */}
      <mesh ref={topSand}>
        <latheGeometry args={[sandProfile, 40]} />
        <meshStandardMaterial {...sandProps} clippingPlanes={topPlanes} />
      </mesh>
      <mesh ref={topCap} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1, 48]} />
        <meshStandardMaterial {...sandProps} />
      </mesh>

      {/* Areia de baixo */}
      <mesh ref={botSand}>
        <latheGeometry args={[sandProfile, 40]} />
        <meshStandardMaterial {...sandProps} clippingPlanes={botPlanes} />
      </mesh>
      <mesh ref={botCap} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1, 48]} />
        <meshStandardMaterial {...sandProps} />
      </mesh>

      {/* Fio de areia caindo */}
      <points ref={stream}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={STREAM} array={streamPositions} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          size={0.03}
          color="#ffd08a"
          sizeAttenuation
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Vidro */}
      <mesh renderOrder={3}>
        <latheGeometry args={[glassProfile, 48]} />
        {/* Standard em vez de Physical+clearcoat: o vidro é 16% opaco e desenhado em dupla face, então o clearcoat custava caro e quase não aparecia */}
        <meshStandardMaterial
          color="#d6f2f5"
          transparent
          opacity={0.16}
          roughness={0.03}
          metalness={0.15}
          envMapIntensity={2.4}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <pointLight position={[0, 0.1, 0]} color="#ffb454" intensity={9} distance={6} />
    </group>
  )
}
