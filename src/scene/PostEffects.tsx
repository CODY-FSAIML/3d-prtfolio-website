import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';

interface PostEffectsProps {
  enabled: boolean;
  enableNoise: boolean;
}

/**
 * Restrained, film-grade postprocessing stack:
 * - Selective mipmap bloom only on true HDR emissives (> 1.08: headlight, taillight,
 *   lantern flames, braziers, supermoon).
 * - Subtle moody vignette framing the riderless café racer.
 * - Optional whisper-light film grain on high-tier desktop GPUs.
 */
export function PostEffects({ enabled, enableNoise }: PostEffectsProps) {
  if (!enabled) return null;

  return (
    <EffectComposer multisampling={0} frameBufferType={undefined}>
      <Bloom
        mipmapBlur
        luminanceThreshold={1.08}
        intensity={0.58}
        radius={0.62}
      />
      <Vignette eskil={false} offset={0.22} darkness={0.68} />
      {enableNoise ? <Noise opacity={0.025} /> : <></>}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
