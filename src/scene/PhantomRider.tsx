import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createGlowDiscTexture, createSoftSmokeTexture } from '../utils/proceduralTextures';
import { createSeededRandom, smoothstep } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';

interface PhantomRiderProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  lowQuality: boolean;
}

/**
 * Refined Phantom Rider — Supernatural Shadow & Smoke Silhouette.
 * Eliminates bright tubular/circular Fresnel outline rings around separate limbs by
 * using a unified dark obsidian-smoke silhouette shader with soft interior alpha
 * attenuation, subtle muted amber backlight catch, and soft smoke billboards.
 */
export function PhantomRider({ scrollStateRef, lowQuality }: PhantomRiderProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyGroupRef = useRef<THREE.Group>(null);
  const plumeRef = useRef<THREE.Points>(null);
  const gatherRef = useRef<THREE.Group>(null);

  const smokeTex = useMemo(() => createSoftSmokeTexture(), []);
  const moteTex = useMemo(
    () => createGlowDiscTexture('rgba(220, 170, 110, 0.78)', 'rgba(12, 12, 14, 0)'),
    []
  );

  // Soft shadow-smoke shader: dark obsidian core with soft feathered silhouette (no bright outline rings!)
  const riderMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uCoreColor: { value: new THREE.Color('#050608') },
        uRimColor: { value: new THREE.Color('#6b4d2e') },
      },
      vertexShader: `
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          vNormalV = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uCoreColor;
        uniform vec3 uRimColor;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;

        void main() {
          vec3 n = normalize(vNormalV);
          vec3 v = normalize(vViewPos);
          float ndotv = clamp(abs(dot(n, v)), 0.0, 1.0);

          // Soft inward alpha falloff so edges dissolve like smoke instead of drawing bright rings
          float edgeSoftness = smoothstep(0.06, 0.58, ndotv);
          // Subtle directional amber catch strictly on upper-right silhouette
          float rimCatch = smoothstep(0.18, 0.55, 1.0 - ndotv) * smoothstep(0.0, 0.8, n.y + 0.35);

          float heightFade = smoothstep(-0.18, 0.28, vLocalPos.y + 0.95);
          vec3 col = mix(uCoreColor, uRimColor, rimCatch * 0.42);
          float alpha = uOpacity * edgeSoftness * heightFade * 0.88;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
  }, []);

  const plumeData = useMemo(() => {
    const count = lowQuality ? 20 : 48;
    const rng = createSeededRandom(3107);
    const positions = new Float32Array(count * 3);
    const origins = new Float32Array(count * 3);
    const drifts = new Float32Array(count * 3);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const ox = (rng() - 0.5) * 0.44;
      const oy = 0.86 + rng() * 0.82;
      const oz = 0.06 + (rng() - 0.5) * 0.68;
      origins[i * 3] = ox;
      origins[i * 3 + 1] = oy;
      origins[i * 3 + 2] = oz;

      drifts[i * 3] = (rng() - 0.5) * 0.75;
      drifts[i * 3 + 1] = 0.3 + rng() * 0.95;
      drifts[i * 3 + 2] = 0.85 + rng() * 1.9;
      phases[i] = rng() * Math.PI * 2;

      positions[i * 3] = ox;
      positions[i * 3 + 1] = oy;
      positions[i * 3 + 2] = oz;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geo, count, origins, drifts, phases };
  }, [lowQuality]);

  useEffect(() => {
    return () => {
      riderMat.dispose();
      plumeData.geo.dispose();
    };
  }, [riderMat, plumeData.geo]);

  const gatherCards = useMemo(
    () => [
      { pos: [0, 0.95, 0.22] as [number, number, number], s: 1.05 },
      { pos: [0.06, 1.18, 0.02] as [number, number, number], s: 0.92 },
      { pos: [-0.06, 1.38, -0.12] as [number, number, number], s: 0.82 },
    ],
    []
  );

  useFrame(({ clock }) => {
    const s = scrollStateRef.current;
    const p = s.smoothProgress;
    const intro = s.introProgress;
    const t = clock.getElapsedTime();

    const introGather = smoothstep(0.32, 0.84, intro);
    const introFadeOut = 1 - smoothstep(0.085, 0.175, p);
    const openingVis = introGather * introFadeOut;
    const finaleVis = smoothstep(0.86, 0.945, p);

    const presence = Math.max(openingVis, finaleVis);
    const dissolvingAmt =
      p > 0.06 && p < 0.22
        ? smoothstep(0.075, 0.16, p)
        : p > 0.83 && p < 0.92
          ? 1 - smoothstep(0.85, 0.92, p)
          : 0;

    if (rootRef.current) {
      rootRef.current.visible = presence > 0.015 || dissolvingAmt > 0.02;
    }
    if (!rootRef.current?.visible) return;

    riderMat.uniforms.uTime.value = t;
    riderMat.uniforms.uOpacity.value = presence * 0.92;

    if (bodyGroupRef.current) {
      bodyGroupRef.current.position.y = Math.sin(t * 1.4) * 0.01;
      bodyGroupRef.current.rotation.x = Math.sin(t * 0.85) * 0.012;
    }

    if (gatherRef.current) {
      gatherRef.current.children.forEach((child, idx) => {
        const sprite = child as THREE.Sprite;
        const swirl = Math.sin(t * 0.85 + idx * 1.9) * 0.06;
        sprite.position.x = gatherCards[idx].pos[0] + swirl;
        sprite.material.opacity = (0.18 + dissolvingAmt * 0.24) * presence;
      });
    }

    if (plumeRef.current) {
      const attr = plumeRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      const spread = 0.06 + dissolvingAmt * 1.1 + (1 - presence) * 0.4;
      for (let i = 0; i < plumeData.count; i++) {
        const ph = plumeData.phases[i];
        const cycle = (t * 0.5 + ph) % 1;
        attr.setXYZ(
          i,
          plumeData.origins[i * 3] + plumeData.drifts[i * 3] * spread * cycle + Math.sin(t * 1.3 + ph) * 0.05,
          plumeData.origins[i * 3 + 1] + plumeData.drifts[i * 3 + 1] * spread * cycle * 0.7,
          plumeData.origins[i * 3 + 2] + plumeData.drifts[i * 3 + 2] * spread * cycle
        );
      }
      attr.needsUpdate = true;
      (plumeRef.current.material as THREE.PointsMaterial).opacity =
        (0.2 + dissolvingAmt * 0.52) * Math.max(presence, dissolvingAmt * 0.75);
    }
  });

  return (
    <group ref={rootRef} name="phantom_rider" visible={false}>
      <group ref={bodyGroupRef} position={[-0.025, 0, 0]}>
        {/* Unified draped dark shadow-cloak silhouette (no bright tubular rings) */}
        <mesh position={[0, 1.54, -0.32]} rotation={[0.32, 0, 0]} scale={[0.92, 1.0, 1.1]} material={riderMat}>
          <sphereGeometry args={[0.135, 14, 12]} />
        </mesh>
        <mesh position={[0, 1.18, 0.04]} rotation={[0.62, 0, 0]} scale={[1.22, 1.0, 0.85]} material={riderMat}>
          <coneGeometry args={[0.26, 0.78, 14]} />
        </mesh>
        <mesh position={[0, 0.94, 0.24]} rotation={[0.25, 0, 0]} scale={[1.15, 0.85, 1.05]} material={riderMat}>
          <sphereGeometry args={[0.18, 12, 10]} />
        </mesh>
        {/* Soft reaching arms tucked close to torso */}
        <mesh position={[-0.21, 1.18, -0.34]} rotation={[1.24, 0.14, 0.16]} material={riderMat}>
          <capsuleGeometry args={[0.052, 0.36, 4, 8]} />
        </mesh>
        <mesh position={[0.21, 1.18, -0.34]} rotation={[1.24, -0.14, -0.16]} material={riderMat}>
          <capsuleGeometry args={[0.052, 0.36, 4, 8]} />
        </mesh>
        {/* Lower legs gripping tank */}
        <mesh position={[-0.21, 0.72, 0.08]} rotation={[0.92, -0.12, -0.1]} material={riderMat}>
          <capsuleGeometry args={[0.072, 0.42, 4, 8]} />
        </mesh>
        <mesh position={[0.21, 0.72, 0.08]} rotation={[0.92, 0.12, 0.1]} material={riderMat}>
          <capsuleGeometry args={[0.072, 0.42, 4, 8]} />
        </mesh>
      </group>

      {/* Soft dark smoke billboards blending silhouette into atmosphere */}
      <group ref={gatherRef}>
        {gatherCards.map((c, idx) => (
          <sprite key={idx} position={c.pos} scale={[c.s, c.s, 1]}>
            <spriteMaterial map={smokeTex} color="#2c2e34" transparent opacity={0.18} depthWrite={false} />
          </sprite>
        ))}
      </group>

      <points ref={plumeRef} geometry={plumeData.geo} frustumCulled={false}>
        <pointsMaterial
          map={moteTex}
          color="#c88d52"
          size={0.085}
          sizeAttenuation
          transparent
          opacity={0.24}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
