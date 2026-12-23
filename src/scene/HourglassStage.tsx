import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { HourglassModel } from './HourglassModel'
import { CinematicEffects, StudioEnvironment } from './Effects'

function PointerRig() {
  useFrame((state) => {
    const { camera, pointer } = state
    camera.position.x += (pointer.x * 0.6 - camera.position.x) * 0.05
    camera.position.y += (0.3 + pointer.y * 0.3 - camera.position.y) * 0.05
    camera.lookAt(0, 0, 0)
  })
  return null
}

/** Ampulheta 3D autônoma, para a página de um tomo. `progress` = 0..1 do tempo já passado. */
export default function HourglassStage({ progress }: { progress?: number }) {
  const box = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)

  // Fora da tela (ao rolar a página) o 3D para de renderizar
  useEffect(() => {
    const el = box.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={box} className="h-full w-full">
    <Canvas
      dpr={[1, 1.25]}
      frameloop={visible && !document.hidden ? 'always' : 'never'}
      camera={{ position: [0, 0.3, 6.3], fov: 36 }}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true
        gl.toneMapping = THREE.ACESFilmicToneMapping
      }}
    >
      {/* Fundo opaco igual ao da página: o pós-processamento não lida bem com alfa.
          A borda é suavizada por uma máscara CSS no contêiner. */}
      <color attach="background" args={['#0b0a0f']} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[-3, 2, -3]} intensity={1.2} color="#6fd3d9" />
      <spotLight position={[0, 5, 3]} angle={0.5} penumbra={1} intensity={50} color="#ffcf8a" />
      <StudioEnvironment />
      <PointerRig />
      <HourglassModel progress={progress} />
      <CinematicEffects />
    </Canvas>
    </div>
  )
}
