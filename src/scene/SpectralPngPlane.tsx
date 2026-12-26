import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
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

/**
 * Lightweight 3D world-space transparent PNG typography plane.
 * - Progressive lifecycle: only loads & uploads the PNG texture to GPU when
 *   scroll approaches `prepareStart`, and disposes when far away.
 * - UV-based ghostly reveal shader (horizontal spectral wipe + subtle luminous frontier)
 *   with zero runtime blur filters and zero per-frame updates when settled.
 * - Participates in 3D perspective, parallax, depth occlusion (`depthTest: true`),
 *   and scene fog.
 */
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
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const shouldLoadRef = useRef(false);
  const prevStateRef = useRef<{ p: number; settled: boolean }>({ p: -1, settled: false });

  const worldW = width * (isMobile ? mobileScale : 1);
  const worldH = worldW / entry.aspect;

  const uniforms = useMemo(
    () => ({
      uMap: { value: null as THREE.Texture | null },
      uReveal: { value: 0 },
      uOpacity: { value: 0 },
      uEdgeColor: { value: new THREE.Color(edgeColor) },
    }),
    [edgeColor]
  );

  // Bounded texture loading & GPU upload ahead of chapter activation
  useEffect(() => {
    let cancelled = false;
    const check = () => {
      const p = scrollStateRef.current.smoothProgress;
      const [prep, , , , outEnd] = range;
      const near = p >= prep && p <= outEnd + 0.08;
      if (near && !shouldLoadRef.current) {
        shouldLoadRef.current = true;
        _loader.load(entry.url, (tex) => {
          if (cancelled) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = true;
          tex.needsUpdate = true;
          setTexture(tex);
        });
      }
    };
    check();
    const id = window.setInterval(check, 180);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [entry.url, range, scrollStateRef]);

  const { gl } = useThree();
  useEffect(() => {
    if (texture && matRef.current) {
      matRef.current.uniforms.uMap.value = texture;
      // Pre-upload texture to GPU ahead of visible transition
      try {
        gl.initTexture(texture);
      } catch {
        // Safe no-op if context not ready
      }
    }
    return () => {
      if (texture) texture.dispose();
    };
  }, [texture, gl]);

  useFrame(() => {
    const p = scrollStateRef.current.smoothProgress;
    const [, rIn, rFull, rHoldEnd, rOut] = range;
    const visible = !!texture && p >= rIn - 0.015 && p <= rOut + 0.015;

    if (meshRef.current) meshRef.current.visible = visible;
    if (!visible || !matRef.current) {
      prevStateRef.current.settled = false;
      return;
    }

    const reveal = smoothstep(rIn, rFull, p);
    const fadeOut = 1 - smoothstep(rHoldEnd, rOut, p);
    const isSettled = reveal >= 0.999 && fadeOut >= 0.999;

    if (isSettled && prevStateRef.current.settled) return;
    if (Math.abs(p - prevStateRef.current.p) < 0.0004 && isSettled) {
      prevStateRef.current.settled = true;
      return;
    }
    prevStateRef.current.p = p;
    prevStateRef.current.settled = isSettled;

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
      renderOrder={3}
    >
      <planeGeometry args={[worldW, worldH]} />
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        depthTest
        side={THREE.DoubleSide}
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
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
            if (tex.a < 0.01) discard;

            // Ghostly left-to-right UV manifestation wipe with soft feathered frontier
            float edge = uReveal * 1.12;
            float mask = 1.0 - smoothstep(edge - 0.14, edge, vUv.x);
            // Subtle luminous frontier traveling across the lettering during reveal
            float frontier = smoothstep(edge - 0.15, edge - 0.05, vUv.x) * (1.0 - smoothstep(edge - 0.05, edge, vUv.x));
            float activeWipe = step(0.01, uReveal) * (1.0 - smoothstep(0.92, 1.0, uReveal));

            vec3 col = tex.rgb + uEdgeColor * frontier * activeWipe * 0.55;
            float alpha = tex.a * mask * uOpacity;
            if (alpha < 0.01) discard;
            gl_FragColor = vec4(col, alpha);
          }
        `}
      />
    </mesh>
  );
}
