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
  /** Subtle mobile width multiplier for portrait readability */
  mobileScale?: number;
  isMobile?: boolean;
  /** Accent tint for leading ghostly wipe edge */
  edgeColor?: string;
}

const _loader = new THREE.TextureLoader();

// Preferred centre and width as fractions of the view. Keep the world
// anchor's parallax, limiting its travel during side views and camera orbits.
type Placement = [number, number, number];
const placements: Record<string, Placement> = {
  'ch01-name': [.5, .22, .56], 'ch01-tagline': [.5, .34, .42],
  'ch01-role': [.5, .43, .47], 'ch01-statement': [.5, .55, .46],
  'ch02-title': [.5, .18, .46], 'ch02-backend': [.28, .34, .44],
  'ch02-ai': [.72, .5, .44], 'ch02-cloud': [.28, .66, .44],
  chapter: [.5, .16, .36], title: [.5, .26, .44], sub: [.5, .37, .36],
  desc: [.25, .56, .44], highlights: [.75, .57, .43],
  'ch07-chapter': [.5, .17, .42], 'ch07-name': [.5, .29, .54],
  'ch07-tagline': [.5, .4, .42], 'ch07-role': [.5, .51, .46],
  'ch07-sub': [.5, .62, .5], 'ch07-bio': [.26, .39, .42],
  'ch07-eng': [.74, .27, .4], 'ch07-disc': [.74, .45, .4],
  'ch07-creat': [.74, .62, .4], 'ch07-invite': [.5, .79, .48],
};
const stacked: Record<string, Placement> = {
  chapter: [.5, .15, .84], title: [.5, .225, .88], sub: [.5, .3, .84],
  desc: [.5, .43, .91], highlights: [.5, .635, .91],
  'ch07-bio': [.5, .22, .9], 'ch07-eng': [.5, .4, .88],
  'ch07-disc': [.5, .52, .84], 'ch07-creat': [.5, .63, .88],
  'ch07-invite': [.5, .75, .9],
};

export function SpectralPngPlane({
  assetKey,
  position,
  rotation = [0, 0, 0],
  width,
  range,
  scrollStateRef,
  mobileScale = 0.86,
  isMobile = false,
  edgeColor = '#d9964e',
}: SpectralPngPlaneProps) {
  const entry = typographyManifest[assetKey];
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const [prep, rIn, rFull, rHoldEnd, rOut] = range;
  const key = placements[assetKey] ? assetKey : assetKey.slice(assetKey.lastIndexOf('-') + 1);
  const normal = placements[key];
  const narrow = stacked[key] ?? [.5, normal[1], .87];

  const worldW = width * (isMobile ? mobileScale : 1);
  const worldH = worldW / entry.aspect;

  const uniforms = useMemo(
    () => ({
      uMap: { value: null as THREE.Texture | null },
      uLayout: { value: new THREE.Vector4() },
      uReveal: { value: 0 },
      uOpacity: { value: 0 },
      uEdgeColor: { value: new THREE.Color(edgeColor) },
    }),
    [edgeColor]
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

  useFrame(({ gl, size }) => {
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
    const aspect = size.width / size.height;
    const [x, y, w] = aspect < .8 ? narrow : normal;
    const view = matRef.current.uniforms;
    view.uMap.value = map.value;
    const maxAspect = aspect < .8 ? .55 : 1.78;
    view.uLayout.value.set(x, y, w * Math.min(1, maxAspect / aspect), aspect / entry.aspect);
    const reveal = smoothstep(rIn, rFull, p);
    const fadeOut = 1 - smoothstep(rHoldEnd, rOut, p);
    const opacity = smoothstep(rIn, rIn + (rFull - rIn) * 0.35, p) * fadeOut;
    matRef.current.uniforms.uReveal.value = reveal;
    matRef.current.uniforms.uOpacity.value = opacity;
  });

  return (
    <mesh
      ref={meshRef}
      position={position}
      rotation={rotation}
      visible={false}
      frustumCulled={false}
      renderOrder={3}
    >
      <planeGeometry args={[worldW, worldH]} />
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        depthTest={false}
        uniforms={uniforms}
        vertexShader={`
          uniform vec4 uLayout;
          varying vec2 vUv;
          void main() {
            // Extend the plane for a soft shadow over bright lamps and the moon.
            vec2 padded = (uv - .5) * vec2(1.28, 1.8);
            vUv = padded + .5;
            vec4 anchor = modelViewMatrix[3];
            vec2 drift = anchor.xy / (12.0 + length(anchor.xyz));
            vec2 centre = (uLayout.xy - 0.5) * vec2(2., -2.) + drift * vec2(.065, .03);
            float zoom = 1.0 - .05 * smoothstep(10., 48., length(anchor.xyz));
            float tilt = (modelViewMatrix * vec4(position, 0.)).z * .009;
            vec2 extent = uLayout.z * vec2(1., uLayout.w) * zoom;
            vec4 clip = projectionMatrix * vec4(0., 0., -max(1., -anchor.z), 1.);
            clip.xy = (centre + padded * 2. * extent * (1. + tilt)) * clip.w;
            gl_Position = clip;
          }
        `}
        fragmentShader={`
          uniform sampler2D uMap;
          uniform float uReveal;
          uniform float uOpacity;
          uniform vec3 uEdgeColor;
          varying vec2 vUv;

          void main() {
            vec4 tex = texture2D(uMap, vUv);
            vec2 border = abs(vUv - .5);
            vec2 falloff = 1. - smoothstep(vec2(.38, .32), vec2(.64, .9), border);
            if (max(border.x, border.y) > .5) tex.a = 0.;

            // Ghostly left-to-right UV manifestation wipe with soft feathered frontier
            float edge = uReveal * 1.14;
            float mask = 1.0 - smoothstep(edge - 0.14, edge, vUv.x);
            // Subtle luminous frontier traveling across the lettering during reveal
            float frontier = smoothstep(edge - 0.15, edge - 0.05, vUv.x) * (1.0 - smoothstep(edge - 0.05, edge, vUv.x));
            float activeWipe = step(0.01, uReveal) * (1.0 - smoothstep(0.92, 1.0, uReveal));

            vec3 col = tex.rgb + uEdgeColor * frontier * activeWipe * 0.55;
            float shade = .58 * falloff.x * falloff.y * smoothstep(.0, .8, uReveal);
            float ink = tex.a * mask;
            float coverage = ink + (1. - ink) * shade;
            float alpha = coverage * uOpacity;
            if (alpha < 0.01) discard;
            gl_FragColor = vec4(col, alpha);
            #include <colorspace_fragment>
            gl_FragColor.rgb *= ink / coverage;
          }
        `}
      />
    </mesh>
  );
}
