import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE, WORLD } from '../config/sceneConfig';
import { createGlowDiscTexture, createSoftSmokeTexture } from '../utils/proceduralTextures';
import { createSeededRandom } from '../utils/seededRandom';

/**
 * Midnight gothic sky dome with atmospheric gradient, procedural starfield,
 * luminous backlit supermoon with volumetric corona, and drifting storm clouds.
 */
export function MidnightSky() {
  const starsRef = useRef<THREE.Points>(null);
  const cloudGroupRef = useRef<THREE.Group>(null);

  const skyUniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color(PALETTE.skyZenith) },
      uHorizon: { value: new THREE.Color(PALETTE.skyHorizon) },
      uMoonDir: { value: WORLD.moonPos.clone().normalize() },
      uMoonGlow: { value: new THREE.Color('#476b9e') },
    }),
    []
  );

  const moonHaloTex = useMemo(
    () => createGlowDiscTexture('rgba(205, 224, 255, 0.72)', 'rgba(55, 88, 138, 0)'),
    []
  );
  const cloudTex = useMemo(() => createSoftSmokeTexture(), []);

  const starGeo = useMemo(() => {
    const rng = createSeededRandom(4242);
    const count = 520;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(0.18 + rng() * 0.82); // upper hemisphere only
      const r = 270;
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
      x: (rng() - 0.5) * 190,
      y: 38 + rng() * 44,
      z: -165 - rng() * 55,
      scaleX: 48 + rng() * 46,
      scaleY: 16 + rng() * 14,
      opacity: 0.14 + rng() * 0.18,
      speed: 0.4 + rng() * 0.65,
      phase: rng() * Math.PI * 2,
    }));
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (starsRef.current) {
      starsRef.current.rotation.y = t * 0.0025;
    }
    if (cloudGroupRef.current) {
      cloudGroupRef.current.children.forEach((child, idx) => {
        const c = clouds[idx];
        if (!c) return;
        child.position.x = c.x + Math.sin(t * 0.04 * c.speed + c.phase) * 14;
      });
    }
  });

  return (
    <group name="midnight_sky">
      {/* Sky dome gradient with moonlight atmospheric scattering */}
      <mesh frustumCulled={false}>
        <sphereGeometry args={[300, 32, 20]} />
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
              vec3 col = mix(uHorizon, uZenith, pow(h, 0.55));
              float moonAmt = max(dot(normalize(vWorldDir), uMoonDir), 0.0);
              col += uMoonGlow * pow(moonAmt, 9.0) * 0.58;
              col += vec3(0.85, 0.92, 1.0) * pow(moonAmt, 140.0) * 0.9;
              gl_FragColor = vec4(col, 1.0);
            }
          `}
        />
      </mesh>

      {/* Subtle twinkling starfield */}
      <points ref={starsRef} geometry={starGeo} frustumCulled={false}>
        <pointsMaterial
          color="#c8dcff"
          size={1.05}
          sizeAttenuation
          transparent
          opacity={0.58}
          depthWrite={false}
          fog={false}
        />
      </points>

      {/* Supermoon disc (high luminance triggers soft bloom halo) */}
      <group position={[WORLD.moonPos.x, WORLD.moonPos.y, WORLD.moonPos.z]}>
        <mesh>
          <sphereGeometry args={[12.5, 32, 32]} />
          <meshBasicMaterial color={[1.55, 1.72, 2.05]} fog={false} toneMapped={false} />
        </mesh>
        <sprite scale={[108, 108, 1]}>
          <spriteMaterial
            map={moonHaloTex}
            color="#8bb1e8"
            transparent
            opacity={0.65}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </sprite>
        <sprite scale={[52, 52, 1]}>
          <spriteMaterial
            map={moonHaloTex}
            color="#dcebff"
            transparent
            opacity={0.52}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </sprite>
      </group>

      {/* Drifting high-altitude gothic clouds backlit by the moon */}
      <group ref={cloudGroupRef}>
        {clouds.map((c) => (
          <mesh key={c.key} position={[c.x, c.y, c.z]}>
            <planeGeometry args={[c.scaleX, c.scaleY]} />
            <meshBasicMaterial
              map={cloudTex}
              color="#3c5273"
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
