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
 * The Phantom Rider — Signature Supernatural Manifestation.
 *
 * Zero heavy human GLB models and zero expensive fluid simulations:
 * - Sculpted lightweight masculine silhouette in a forward-leaning café-racer
 *   riding posture (helmeted contour, tapered torso, shoulders, upper/forearms
 *   reaching handlebars, thighs/calves gripping tank & pegs).
 * - Custom animated noise + Fresnel GLSL smoke shader with restrained amber rim lighting.
 * - GPU smoke & ash dispersion plume when dissolving into motion.
 *
 * Reversible scroll-synchronized choreography:
 * 1. Opening beat (intro < 0.35): motorcycle appears riderless.
 * 2. Gathering (intro 0.35..0.68): smoke coils condense upward above the seat.
 * 3. Manifested (intro 0.68..1.0, scroll 0..0.095): poised amber-rimmed silhouette.
 * 4. Dissolves into drifting particles as the bike rides through the gate (0.095..0.18).
 * 5. Quietly re-manifests at the final Architect portal (0.87..0.96).
 */
export function PhantomRider({ scrollStateRef, lowQuality }: PhantomRiderProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyGroupRef = useRef<THREE.Group>(null);
  const plumeRef = useRef<THREE.Points>(null);
  const gatherRef = useRef<THREE.Group>(null);

  const smokeTex = useMemo(() => createSoftSmokeTexture(), []);
  const moteTex = useMemo(
    () => createGlowDiscTexture('rgba(235, 178, 112, 0.9)', 'rgba(18, 16, 16, 0)'),
    []
  );

  // Custom animated Fresnel + procedural smoke shader (restrained ivory/ash/amber rim)
  const riderMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uCoreColor: { value: new THREE.Color('#090a0d') },
        uRimColor: { value: new THREE.Color('#e09850') },
        uLowMode: { value: lowQuality ? 1.0 : 0.0 },
      },
      vertexShader: `
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;
        uniform float uTime;
        uniform float uOpacity;
        uniform float uLowMode;
        void main() {
          vLocalPos = position;
          vec3 p = position;
          // Subtle living smoky edge drift (skipped on low tier for zero extra cost)
          if (uLowMode < 0.5) {
            float w = sin(uTime * 1.9 + position.y * 5.0 + position.z * 3.5) * 0.011;
            p += normal * w * (1.15 - uOpacity * 0.5);
          }
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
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
        uniform float uLowMode;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          vec3 n = normalize(vNormalV);
          vec3 v = normalize(vViewPos);
          float ndotv = abs(dot(n, v));
          float fres = pow(1.0 - ndotv, 2.15);

          float smokeMask = 1.0;
          if (uLowMode < 0.5) {
            vec2 uv = vec2(vLocalPos.x * 3.5 + uTime * 0.14, vLocalPos.y * 2.8 - uTime * 0.34);
            float n1 = vnoise(uv);
            float n2 = vnoise(uv * 2.1 - vec2(uTime * 0.1, uTime * 0.2));
            smokeMask = smoothstep(0.18, 0.88, n1 * 0.65 + n2 * 0.35 + uOpacity * 0.35);
          }

          // Vertical condensation fade — dissolves naturally upward & at ankles
          float heightFade = smoothstep(-0.22, 0.25, vLocalPos.y + 0.95);
          vec3 col = mix(uCoreColor, uRimColor * 1.15, fres * 0.88);
          float alpha = uOpacity * (0.48 + fres * 0.52) * smokeMask * heightFade;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.9));
        }
      `,
    });
  }, [lowQuality]);

  // GPU dissolution / gathering smoke particle pool
  const plumeData = useMemo(() => {
    const count = lowQuality ? 28 : 72;
    const rng = createSeededRandom(3107);
    const positions = new Float32Array(count * 3);
    const origins = new Float32Array(count * 3);
    const drifts = new Float32Array(count * 3);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Seed around the seated torso, shoulders & helmet silhouette
      const ox = (rng() - 0.5) * 0.48;
      const oy = 0.86 + rng() * 0.88;
      const oz = 0.06 + (rng() - 0.5) * 0.72;
      origins[i * 3] = ox;
      origins[i * 3 + 1] = oy;
      origins[i * 3 + 2] = oz;

      drifts[i * 3] = (rng() - 0.5) * 0.85;
      drifts[i * 3 + 1] = 0.35 + rng() * 1.1;
      drifts[i * 3 + 2] = 0.95 + rng() * 2.2;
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

  // Subtle layered smoke wisps gathering above the seat during condensation
  const gatherCards = useMemo(
    () => [
      { pos: [0, 0.92, 0.25] as [number, number, number], s: 0.95 },
      { pos: [0.12, 1.15, 0.05] as [number, number, number], s: 0.82 },
      { pos: [-0.1, 1.38, -0.08] as [number, number, number], s: 0.76 },
    ],
    []
  );

  useFrame(({ clock }) => {
    const s = scrollStateRef.current;
    const p = s.smoothProgress;
    const intro = s.introProgress;
    const t = clock.getElapsedTime();

    // Manifestation envelope:
    // Opening: appears smoothly as intro completes -> stays vivid early -> dissolves into particles
    const introGather = smoothstep(0.32, 0.84, intro);
    const introFadeOut = 1 - smoothstep(0.085, 0.175, p);
    const openingVis = introGather * introFadeOut;

    // Bookend re-manifestation at Chapter VI — The Architect final portal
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
    riderMat.uniforms.uOpacity.value = presence * 0.9;

    // Subtle composed breathing motion in upper body
    if (bodyGroupRef.current) {
      bodyGroupRef.current.position.y = Math.sin(t * 1.45) * 0.012;
      bodyGroupRef.current.rotation.x = Math.sin(t * 0.9) * 0.014;
    }

    if (gatherRef.current) {
      gatherRef.current.visible = !lowQuality && presence > 0.02;
      if (gatherRef.current.visible) {
        gatherRef.current.children.forEach((child, idx) => {
          const sprite = child as THREE.Sprite;
          const swirl = Math.sin(t * 0.9 + idx * 1.9) * 0.08;
          sprite.position.x = gatherCards[idx].pos[0] + swirl;
          sprite.material.opacity = (0.12 + dissolvingAmt * 0.22) * presence;
        });
      }
    }

    if (plumeRef.current) {
      const attr = plumeRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      const spread = 0.08 + dissolvingAmt * 1.15 + (1 - presence) * 0.45;
      for (let i = 0; i < plumeData.count; i++) {
        const ph = plumeData.phases[i];
        const cycle = (t * 0.52 + ph) % 1;
        const ox = plumeData.origins[i * 3];
        const oy = plumeData.origins[i * 3 + 1];
        const oz = plumeData.origins[i * 3 + 2];

        attr.setXYZ(
          i,
          ox + plumeData.drifts[i * 3] * spread * cycle + Math.sin(t * 1.4 + ph) * 0.06,
          oy + plumeData.drifts[i * 3 + 1] * spread * cycle * 0.72,
          oz + plumeData.drifts[i * 3 + 2] * spread * cycle
        );
      }
      attr.needsUpdate = true;
      (plumeRef.current.material as THREE.PointsMaterial).opacity =
        (0.24 + dissolvingAmt * 0.58) * Math.max(presence, dissolvingAmt * 0.8);
    }
  });

  // Oriented to match the café racer's native -Z forward axis & scaled seat height
  return (
    <group ref={rootRef} name="phantom_rider" visible={false}>
      <group ref={bodyGroupRef} position={[-0.025, 0, 0]}>
        {/* Sculpted helmeted head silhouette (leaning gracefully forward over tank) */}
        <mesh position={[0, 1.56, -0.34]} rotation={[0.32, 0, 0]} scale={[0.92, 1.0, 1.12]} material={riderMat}>
          <sphereGeometry args={[0.135, 14, 12]} />
        </mesh>

        {/* Neck column */}
        <mesh position={[0, 1.42, -0.24]} rotation={[0.55, 0, 0]} material={riderMat}>
          <cylinderGeometry args={[0.068, 0.082, 0.14, 10]} />
        </mesh>

        {/* Broad athletic upper torso (tapered café-racer tuck) */}
        <mesh position={[0, 1.24, -0.02]} rotation={[0.68, 0, 0]} scale={[1.28, 1.0, 0.76]} material={riderMat}>
          <capsuleGeometry args={[0.165, 0.34, 8, 14]} />
        </mesh>

        {/* Shoulders */}
        <mesh position={[-0.2, 1.32, -0.15]} scale={[1.05, 0.85, 0.9]} material={riderMat}>
          <sphereGeometry args={[0.105, 10, 10]} />
        </mesh>
        <mesh position={[0.2, 1.32, -0.15]} scale={[1.05, 0.85, 0.9]} material={riderMat}>
          <sphereGeometry args={[0.105, 10, 10]} />
        </mesh>

        {/* Pelvis / lower coat seated flush on saddle */}
        <mesh position={[0, 0.97, 0.28]} rotation={[0.22, 0, 0]} scale={[1.18, 0.82, 1.0]} material={riderMat}>
          <sphereGeometry args={[0.165, 12, 10]} />
        </mesh>

        {/* Left & Right upper arms reaching forward-down to clip-on handlebars */}
        <mesh position={[-0.22, 1.22, -0.3]} rotation={[1.12, 0.12, 0.18]} material={riderMat}>
          <capsuleGeometry args={[0.056, 0.24, 6, 10]} />
        </mesh>
        <mesh position={[0.22, 1.22, -0.3]} rotation={[1.12, -0.12, -0.18]} material={riderMat}>
          <capsuleGeometry args={[0.056, 0.24, 6, 10]} />
        </mesh>

        {/* Left & Right forearms gripping handlebars */}
        <mesh position={[-0.24, 1.15, -0.52]} rotation={[1.45, -0.06, 0.08]} material={riderMat}>
          <capsuleGeometry args={[0.044, 0.24, 6, 10]} />
        </mesh>
        <mesh position={[0.24, 1.15, -0.52]} rotation={[1.45, 0.06, -0.08]} material={riderMat}>
          <capsuleGeometry args={[0.044, 0.24, 6, 10]} />
        </mesh>

        {/* Left & Right thighs gripping fuel tank knees */}
        <mesh position={[-0.22, 0.86, 0.04]} rotation={[1.18, -0.12, -0.12]} material={riderMat}>
          <capsuleGeometry args={[0.082, 0.34, 6, 10]} />
        </mesh>
        <mesh position={[0.22, 0.86, 0.04]} rotation={[1.18, 0.12, 0.12]} material={riderMat}>
          <capsuleGeometry args={[0.082, 0.34, 6, 10]} />
        </mesh>

        {/* Left & Right lower legs angled back onto rearsets */}
        <mesh position={[-0.24, 0.56, 0.16]} rotation={[-0.68, 0, -0.04]} material={riderMat}>
          <capsuleGeometry args={[0.062, 0.34, 6, 10]} />
        </mesh>
        <mesh position={[0.24, 0.56, 0.16]} rotation={[-0.68, 0, 0.04]} material={riderMat}>
          <capsuleGeometry args={[0.062, 0.34, 6, 10]} />
        </mesh>

        {/* Subtle amber coat-edge shoulder rim accent light */}
        <pointLight
          position={[0.38, 1.58, -0.2]}
          color="#e59d52"
          intensity={2.6}
          distance={3.2}
          decay={2.1}
        />
      </group>

      {/* Gathering smoke wisps */}
      <group ref={gatherRef}>
        {gatherCards.map((c, idx) => (
          <sprite key={idx} position={c.pos} scale={[c.s, c.s, 1]}>
            <spriteMaterial
              map={smokeTex}
              color="#47494e"
              transparent
              opacity={0.14}
              depthWrite={false}
            />
          </sprite>
        ))}
      </group>

      {/* GPU particle dispersion & ember shimmer */}
      <points ref={plumeRef} geometry={plumeData.geo} frustumCulled={false}>
        <pointsMaterial
          map={moteTex}
          color="#d99a5b"
          size={0.095}
          sizeAttenuation
          transparent
          opacity={0.3}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
