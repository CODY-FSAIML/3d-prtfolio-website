import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE, WORLD } from '../config/sceneConfig';
import { createGlowDiscTexture, createSoftSmokeTexture } from '../utils/proceduralTextures';
import { createSeededRandom } from '../utils/seededRandom';

/**
 * Refined obsidian & pale ash-silver gothic sky dome with subtle stars,
 * monumental backlit silver supermoon, and drifting ash storm clouds.
 */
export function MidnightSky() {
  const starsRef = useRef<THREE.Points>(null);
  const cloudGroupRef = useRef<THREE.Group>(null);

  const skyUniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color(PALETTE.skyZenith) },
      uHorizon: { value: new THREE.Color(PALETTE.skyHorizon) },
      uMoonDir: { value: WORLD.moonPos.clone().normalize() },
      uMoonGlow: { value: new THREE.Color('#4a4f59') },
    }),
    []
  );

  const moonHaloTex = useMemo(
    () => createGlowDiscTexture('rgba(226, 224, 218, 0.65)', 'rgba(65, 70, 78, 0)'),
    []
  );
  const cloudTex = useMemo(() => createSoftSmokeTexture(), []);

  const starGeo = useMemo(() => {
    const rng = createSeededRandom(4242);
    const count = 480;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(0.2 + rng() * 0.8);
      const r = 420;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  const clouds = useMemo(() => {
    const rng = createSeededRandom(9901);
    return Array.from({ length: 14 }, (_, i) => ({
      key: i,
      x: (rng() - 0.5) * 260,
      y: 44 + rng() * 52,
      z: -310 - rng() * 75,
      scaleX: 72 + rng() * 68,
      scaleY: 22 + rng() * 18,
      opacity: 0.14 + rng() * 0.16,
      speed: 0.32 + rng() * 0.52,
      phase: rng() * Math.PI * 2,
    }));
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (starsRef.current) starsRef.current.rotation.y = t * 0.0018;
    if (cloudGroupRef.current) {
      cloudGroupRef.current.children.forEach((child, idx) => {
        const c = clouds[idx];
        if (!c) return;
        child.position.x = c.x + Math.sin(t * 0.032 * c.speed + c.phase) * 18;
      });
    }
  });

  return (
    <group name="midnight_sky">
      <mesh frustumCulled={false}>
        <sphereGeometry args={[480, 32, 20]} />
        <shaderMaterial
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
          uniforms={skyUniforms}
          vertexShader={`
            varying vec3 vWorldDir;
            void main() {
              vec4 wp = modelMatrix * vec4(position, 1.0);
              vWorldDir = normalize(position);
              gl_Position = projectionMatrix * viewMatrix * wp;
            }
          `}
          fragmentShader={`
            uniform vec3 uZenith;
            uniform vec3 uHorizon;
            uniform vec3 uMoonDir;
            uniform vec3 uMoonGlow;
            varying vec3 vWorldDir;
            void main() {
              float h = clamp(vWorldDir.y, 0.0, 1.0);
              vec3 col = mix(uHorizon, uZenith, pow(h, 0.58));
              float moonAmt = max(dot(normalize(vWorldDir), uMoonDir), 0.0);
              col += uMoonGlow * pow(moonAmt, 10.0) * 0.55;
              col += vec3(0.88, 0.87, 0.84) * pow(moonAmt, 160.0) * 0.72;
              gl_FragColor = vec4(col, 1.0);
            }
          `}
        />
      </mesh>

      <points ref={starsRef} geometry={starGeo} frustumCulled={false}>
        <pointsMaterial
          color="#d2d4d8"
          size={1.25}
          sizeAttenuation
          transparent
          opacity={0.46}
          depthWrite={false}
          fog={false}
        />
      </points>

      <group position={[WORLD.moonPos.x, WORLD.moonPos.y, WORLD.moonPos.z]}>
        <mesh>
          <sphereGeometry args={[18.5, 32, 32]} />
          <meshBasicMaterial color={[1.45, 1.43, 1.38]} fog={false} toneMapped={false} />
        </mesh>
        <sprite scale={[145, 145, 1]}>
          <spriteMaterial
            map={moonHaloTex}
            color="#989fa8"
            transparent
            opacity={0.55}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </sprite>
        <sprite scale={[72, 72, 1]}>
          <spriteMaterial
            map={moonHaloTex}
            color="#dcdbd5"
            transparent
            opacity={0.48}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </sprite>
      </group>

      <group ref={cloudGroupRef}>
        {clouds.map((c) => (
          <mesh key={c.key} position={[c.x, c.y, c.z]}>
            <planeGeometry args={[c.scaleX, c.scaleY]} />
            <meshBasicMaterial
              map={cloudTex}
              color="#3c4048"
              transparent
              opacity={c.opacity}
              depthWrite={false}
              fog={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
