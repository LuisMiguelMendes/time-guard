import { Environment, Lightformer } from '@react-three/drei'
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing'

/** Reflexos de estúdio sem baixar nenhum HDR: só "softboxes" quentes e frios. */
export function StudioEnvironment() {
  return (
    <Environment resolution={256} frames={1}>
      <Lightformer form="rect" intensity={4} color="#ffcf8a" position={[0, 4, 2]} scale={[7, 2, 1]} />
      <Lightformer
        form="rect"
        intensity={2.5}
        color="#6fd3d9"
        position={[-5, 1, -2]}
        rotation-y={Math.PI / 2}
        scale={[6, 3, 1]}
      />
      <Lightformer form="ring" intensity={3} color="#ffb454" position={[4, 0, 3]} scale={3} />
      <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, -4, 1]} scale={[8, 1, 1]} />
    </Environment>
  )
}

/** Brilho (bloom), vinheta e grão: o "acabamento de filme". `light` = versão econômica para celular. */
export function CinematicEffects({ light = false }: { light?: boolean }) {
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom intensity={light ? 0.8 : 0.95} luminanceThreshold={0.25} luminanceSmoothing={0.25} mipmapBlur levels={light ? 3 : 5} />
      <Vignette offset={0.2} darkness={0.85} />
      {light ? <></> : <Noise opacity={0.06} />}
    </EffectComposer>
  )
}
