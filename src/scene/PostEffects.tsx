import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';

interface PostEffectsProps {
  enabled: boolean;
  enableNoise: boolean;
}

/**
 * Selective HDR bloom only on true emissives (> 1.18: headlight lens, crimson LED tail slit,
 * lantern flames, ritual sigils, pale supermoon). Restrained vignette & optional whisper grain.
 */
export function PostEffects({ enabled, enableNoise }: PostEffectsProps) {
  if (!enabled) return null;

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        mipmapBlur
        luminanceThreshold={1.18}
        intensity={0.48}
        radius={0.56}
      />
      <Vignette eskil={false} offset={0.24} darkness={0.72} />
      {enableNoise ? <Noise opacity={0.022} /> : <></>}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
