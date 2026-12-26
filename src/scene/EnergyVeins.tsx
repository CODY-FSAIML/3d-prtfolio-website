import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ROAD_CURVE } from '../config/sceneConfig';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';

interface EnergyVeinsProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
}

/**
 * Priority 4 — Subtle supernatural crimson/amber energy pulse traveling along
 * the wet road centerline ahead of the motorcycle as major chapters awaken.
 * 100% driven by scrollProgress and smoothly reversible.
 */
export function EnergyVeins({ scrollStateRef }: EnergyVeinsProps) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const ribbonGeo = useMemo(() => {
    const segs = 220;
    const halfW = 0.085;
    const up = new THREE.Vector3(0, 1, 0);
    const p = new THREE.Vector3();
    const t = new THREE.Vector3();
    const right = new THREE.Vector3();

    const pos: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];

    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      ROAD_CURVE.getPointAt(u, p);
      ROAD_CURVE.getTangentAt(u, t).normalize();
      right.crossVectors(t, up).normalize();
      pos.push(
        p.x - right.x * halfW, p.y + 0.068, p.z - right.z * halfW,
        p.x + right.x * halfW, p.y + 0.068, p.z + right.z * halfW
      );
      uvs.push(0, u, 1, u);
      if (i < segs) {
        const b = i * 2;
        idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    return g;
  }, []);

  const uniforms = useMemo(
    () => ({
      uProgress: { value: 0 },
      uTime: { value: 0 },
    }),
    []
  );

  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.uniforms.uProgress.value = scrollStateRef.current.smoothProgress;
      matRef.current.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  return (
    <mesh geometry={ribbonGeo} renderOrder={2} name="supernatural_energy_veins">
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform float uProgress;
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            // Soft leading pulse racing narrowly ahead of the bike position
            float distAhead = vUv.y - uProgress;
            float wave = exp(-pow((distAhead - 0.025) / 0.032, 2.0));
            // Gentle chapter awakening energy near Discovery, Mausoleum & Architect
            float c1 = exp(-pow((vUv.y - 0.42) / 0.06, 2.0)) * smoothstep(0.28, 0.42, uProgress);
            float c2 = exp(-pow((vUv.y - 0.75) / 0.07, 2.0)) * smoothstep(0.62, 0.75, uProgress);
            float c3 = exp(-pow((vUv.y - 0.94) / 0.06, 2.0)) * smoothstep(0.82, 0.94, uProgress);
            float crossFade = smoothstep(0.0, 0.42, vUv.x) * (1.0 - smoothstep(0.58, 1.0, vUv.x));
            float flicker = 0.85 + 0.15 * sin(uTime * 3.5 + vUv.y * 85.0);
            float strength = (wave * 0.75 + (c1 + c2 + c3) * 0.95) * crossFade * flicker;
            vec3 col = mix(vec3(0.85, 0.16, 0.22), vec3(0.96, 0.56, 0.26), c1 + c3 * 0.6);
            gl_FragColor = vec4(col * 1.45, strength * 0.65);
          }
        `}
      />
    </mesh>
  );
}
