import { useEffect, useMemo, useRef } from 'react';
import { Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { preloadFont } from 'troika-three-text';
import * as THREE from 'three';
import { createGlowDiscTexture, createSoftSmokeTexture } from '../utils/proceduralTextures';
import { smoothstep } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';

export const FONT_PATHS = {
  display: '/fonts/cinzel.ttf',
  mono: '/fonts/jetbrains-mono.ttf',
} as const;

let _fontsPreloaded = false;
export function preloadSpectralFonts(): void {
  if (_fontsPreloaded || typeof window === 'undefined') return;
  _fontsPreloaded = true;
  try {
    preloadFont({ font: FONT_PATHS.display, characters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.-·&/ ' }, () => {});
    preloadFont({ font: FONT_PATHS.mono, characters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.-·&/ ' }, () => {});
  } catch {
    // Graceful fallback if worker preload fails in restricted contexts
  }
}

export interface SpectralInscriptionProps {
  text: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  fontSize?: number;
  font?: 'display' | 'mono';
  color?: string;
  edgeColor?: string;
  letterSpacing?: number;
  maxWidth?: number;
  textAlign?: 'left' | 'center' | 'right';
  /** Scroll range [fadeInStart, revealEnd, fadeOutStart, fadeOutEnd] */
  range: [number, number, number, number];
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  lowQuality?: boolean;
  /** Estimated local half-width for leading spectral edge sweep */
  halfWidth?: number;
}

/**
 * Reusable world-space SDF/MSDF ghost-writing inscription.
 * Uses Troika's single-draw-call SDF renderer with GPU `uTroikaClipRect`
 * sweeping horizontally as though written by an invisible presence, paired
 * with a restrained traveling luminous edge spark and soft smoke wisp.
 *
 * - Zero per-character draw calls.
 * - Zero per-frame Web Worker sync() overhead.
 * - 100% deterministic & reversible with forward/reverse scrolling.
 * - Respects scene fog, perspective, parallax, and environmental occlusion.
 */
export function SpectralInscription({
  text,
  position,
  rotation = [0, 0, 0],
  fontSize = 0.85,
  font = 'display',
  color = '#ebe6db',
  edgeColor = '#d9964e',
  letterSpacing = 0.14,
  maxWidth = 18,
  textAlign = 'center',
  range,
  scrollStateRef,
  lowQuality = false,
  halfWidth,
}: SpectralInscriptionProps) {
  const groupRef = useRef<THREE.Group>(null);
  const textRef = useRef<any>(null);
  const sparkRef = useRef<THREE.Sprite>(null);
  const wispRef = useRef<THREE.Sprite>(null);
  const prevStateRef = useRef<{ p: number; settled: boolean }>({ p: -1, settled: false });

  const estHalfW = useMemo(() => {
    if (halfWidth) return halfWidth;
    return Math.min(maxWidth * 0.55, Math.max(1.2, text.length * fontSize * (0.34 + letterSpacing * 0.45)));
  }, [halfWidth, maxWidth, text.length, fontSize, letterSpacing]);

  const glowTex = useMemo(
    () => createGlowDiscTexture('rgba(248, 240, 224, 0.92)', 'rgba(180, 120, 62, 0)'),
    []
  );
  const smokeTex = useMemo(() => createSoftSmokeTexture(), []);

  useEffect(() => {
    preloadSpectralFonts();
  }, []);

  useFrame(({ clock }) => {
    const p = scrollStateRef.current.smoothProgress;
    const [rIn, rFull, rHoldEnd, rOut] = range;

    const visible = p >= rIn - 0.015 && p <= rOut + 0.015;
    if (groupRef.current) groupRef.current.visible = visible;
    if (!visible) {
      prevStateRef.current.settled = false;
      return;
    }

    const reveal = smoothstep(rIn, rFull, p);
    const fadeOut = 1 - smoothstep(rHoldEnd, rOut, p);
    const isSettled = reveal >= 0.999 && fadeOut >= 0.999;

    // Skip per-frame uniform/sprite work once inscription has fully manifested and is holding steady
    if (isSettled && prevStateRef.current.settled) {
      return;
    }
    if (Math.abs(p - prevStateRef.current.p) < 0.0004 && isSettled) {
      prevStateRef.current.settled = true;
      return;
    }
    prevStateRef.current.p = p;
    prevStateRef.current.settled = isSettled;

    const t = clock.getElapsedTime();
    const opacity = smoothstep(rIn, rIn + (rFull - rIn) * 0.35, p) * fadeOut;

    const tm = textRef.current;
    if (tm && tm.material && tm.material.uniforms) {
      // Directly drive GPU shader uniforms without triggering Troika worker sync!
      const u = tm.material.uniforms;
      if (u.uTroikaFillOpacity) u.uTroikaFillOpacity.value = opacity * 0.92;
      if (u.uTroikaClipRect) {
        const rightEdge = THREE.MathUtils.lerp(-estHalfW - 0.3, estHalfW + 0.4, reveal);
        u.uTroikaClipRect.value.set(-estHalfW - 0.6, -fontSize * 3.5, rightEdge, fontSize * 3.5);
      }
    } else if (tm) {
      tm.fillOpacity = opacity * 0.92;
    }

    // Restrained luminous writing frontier active strictly during manifestation sweep
    if (sparkRef.current) {
      const writing = !lowQuality && reveal > 0.04 && reveal < 0.96 && fadeOut > 0.2;
      sparkRef.current.visible = writing;
      if (writing) {
        const sx = THREE.MathUtils.lerp(-estHalfW, estHalfW, reveal);
        sparkRef.current.position.set(sx, Math.sin(t * 7.5) * fontSize * 0.14, 0.08);
        sparkRef.current.material.opacity = Math.sin(reveal * Math.PI) * 0.68 * fadeOut;
        const s = fontSize * (1.25 + Math.sin(t * 11) * 0.18);
        sparkRef.current.scale.set(s * 0.85, s * 1.45, 1);
      }
    }

    // Soft gathering smoke wisp during materialization/dissolution only
    if (wispRef.current) {
      const showWisp = !lowQuality && opacity > 0.04 && (reveal < 0.98 || fadeOut < 0.95);
      wispRef.current.visible = showWisp;
      if (showWisp) {
        wispRef.current.position.x = Math.sin(t * 0.6) * 0.4;
        wispRef.current.material.opacity = (1 - reveal * 0.65) * 0.18 * fadeOut;
      }
    }
  });

  return (
    <group ref={groupRef} position={position} rotation={rotation} visible={false}>
      <Text
        ref={textRef}
        font={font === 'display' ? FONT_PATHS.display : FONT_PATHS.mono}
        fontSize={fontSize}
        color={color}
        letterSpacing={letterSpacing}
        maxWidth={maxWidth}
        textAlign={textAlign}
        anchorX="center"
        anchorY="middle"
        fillOpacity={0}
        clipRect={[-estHalfW - 0.6, -fontSize * 3.5, estHalfW + 0.6, fontSize * 3.5]}
        depthOffset={-1}
      >
        {text}
      </Text>

      {!lowQuality && (
        <>
          <sprite ref={sparkRef} visible={false} scale={[fontSize, fontSize * 1.5, 1]}>
            <spriteMaterial
              map={glowTex}
              color={edgeColor}
              transparent
              opacity={0}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
          <sprite ref={wispRef} visible={false} position={[0, 0, -0.15]} scale={[estHalfW * 2.2, fontSize * 3.2, 1]}>
            <spriteMaterial
              map={smokeTex}
              color="#7a808a"
              transparent
              opacity={0}
              depthWrite={false}
            />
          </sprite>
        </>
      )}
    </group>
  );
}
