import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import typographyManifest from '../data/typographyManifest.json';
import { smoothstep } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';

export type TypographyKey = keyof typeof typographyManifest;

interface SpectralPngPlaneProps {
  assetKey: TypographyKey;
  position: [number, number, number];
  rotation?: [number, number, number];
  /** World-space width in meters (height is derived automatically from exact PNG aspect ratio) */
  width: number;
  /** Scroll range [prepareStart, fadeInStart, fullReveal, holdEnd, fadeOutEnd] */
  range: [number, number, number, number, number];
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
}

const sharedPlane = new THREE.PlaneGeometry(1, 1);
const _loader = new THREE.TextureLoader();

export function SpectralPngPlane({
  assetKey,
  position,
  rotation = [0, 0, 0],
  width,
  range,
  scrollStateRef,
}: SpectralPngPlaneProps) {
  const entry = typographyManifest[assetKey];
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const [prep, rIn, rFull, rHoldEnd, rOut] = range;
  const uniforms = useMemo(
    () => ({
      uMap: { value: null as THREE.Texture | null },
      uOpacity: { value: 0 },
    }),
    []
  );

  // Own one request per active interval. Array props change on UI renders.
  const loading = useRef(false);
  const retryAfter = useRef(0);
  const generation = useRef(0);
  useEffect(() => () => {
    generation.current++;
    loading.current = false;
    uniforms.uMap.value?.dispose();
    uniforms.uMap.value = null;
  }, [uniforms, entry.url]);

  useFrame(({ gl }) => {
    const p = scrollStateRef.current.smoothProgress;
    const mesh = meshRef.current;
    if (!mesh) return;
    const map = uniforms.uMap;
    mesh.visible = !!map.value && p >= rIn && p <= rOut;
    if (p < prep || p > rOut + .08) {
      if (map.value || loading.current) {
        generation.current++;
        loading.current = false;
        map.value?.dispose();
        map.value = null;
      }
      return;
    }
    if (!map.value && !loading.current && performance.now() >= retryAfter.current) {
      loading.current = true;
      const id = generation.current;
      _loader.load(entry.url, tex => {
        if (generation.current !== id) return tex.dispose();
        tex.colorSpace = THREE.SRGBColorSpace;
        map.value = tex;
        loading.current = false;
        gl.initTexture(tex);
      }, undefined, () => {
        if (generation.current !== id) return;
        loading.current = false;
        retryAfter.current = performance.now() + 3000;
      });
    }
    if (!mesh.visible || !matRef.current) return;
    matRef.current.uniforms.uMap.value = map.value;
    const reveal = smoothstep(rIn, rFull, p);
    const fadeOut = 1 - smoothstep(rHoldEnd, rOut, p);
    const opacity = reveal * fadeOut;
    matRef.current.uniforms.uOpacity.value = opacity;
    // Motion stays in the landmark frame and stops completely during the hold.
    const rise = 1 - opacity;
    mesh.position.set(position[0] * (1 - .28 * rise), position[1] - rise * 2.2, position[2] - rise * 1.4);
    mesh.rotation.set(rotation[0] - .32 * rise, rotation[1] + .85 * rise, rotation[2] - .08 * rise);
    const w = width * (1 - .28 * rise);
    mesh.scale.set(w * 1.28, w * 1.8 / entry.aspect, 1);
  });

  return (
    <mesh
      ref={meshRef}
      geometry={sharedPlane}
      visible={false}
      renderOrder={3}
    >
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        depthTest={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = (uv - .5) * vec2(1.28, 1.8) + .5;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          }
        `}
        fragmentShader={`
          uniform sampler2D uMap;
          uniform float uOpacity;
          varying vec2 vUv;

          void main() {
            vec4 tex = texture2D(uMap, vUv);
            vec2 border = abs(vUv - .5);
            vec2 falloff = 1. - smoothstep(vec2(.38, .32), vec2(.64, .9), border);
            if (max(border.x, border.y) > .5) tex.a = 0.;

            float shade = .64 * falloff.x * falloff.y;
            float ink = tex.a;
            float coverage = ink + (1. - ink) * shade;
            float alpha = coverage * uOpacity;
            if (alpha < 0.01) discard;
            gl_FragColor = vec4(tex.rgb, alpha);
            #include <colorspace_fragment>
            gl_FragColor.rgb *= ink / coverage;
          }
        `}
      />
    </mesh>
  );
}
