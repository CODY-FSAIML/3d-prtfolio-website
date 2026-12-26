import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getModelPath, PALETTE } from '../config/sceneConfig';
import { createGlowDiscTexture } from '../utils/proceduralTextures';

interface WallLanternProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  withLight?: boolean;
  lowQuality?: boolean;
  lightIntensity?: number;
  lightDistance?: number;
  flickerOffset?: number;
}

/**
 * Reusable medieval wall-mounted lantern using the optimized GLB (3,422 tris).
 * Scaled from its native ~48.38 unit height to ~1.25m by default, with warm
 * flickering amber flame glow that catches selective bloom.
 */
// Shared singleton material keeps all mounted lanterns in one shader state
let _sharedLanternMat: THREE.MeshStandardMaterial | null = null;

export function WallLantern({
  position,
  rotation = [0, 0, 0],
  scale = 0.026,
  withLight = false,
  lowQuality = false,
  lightIntensity = 18,
  lightDistance = 16,
  flickerOffset = 0,
}: WallLanternProps) {
  const { scene } = useGLTF(getModelPath('lantern', lowQuality));
  const lightRef = useRef<THREE.PointLight>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Sprite>(null);

  const glowTex = useMemo(
    () => createGlowDiscTexture('rgba(255, 195, 118, 0.85)', 'rgba(255, 100, 32, 0)'),
    []
  );

  const cloned = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
        if (!_sharedLanternMat) {
          const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
          if (srcMat instanceof THREE.MeshStandardMaterial) {
            const m = srcMat.clone();
            m.metalness = Math.max(m.metalness, 0.65);
            m.roughness = Math.min(m.roughness, 0.58);
            m.emissive = new THREE.Color(PALETTE.lanternFlame);
            m.emissiveIntensity = 2.6;
            m.toneMapped = false;
            _sharedLanternMat = m;
          }
        }
        if (_sharedLanternMat) obj.material = _sharedLanternMat;
      }
    });
    return clone;
  }, [scene]);

  useEffect(() => {
    // Shared textures & material persist for scene lifetime (prevents re-upload stalls)
    return () => {};
  }, [glowTex]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() + flickerOffset;
    const flicker =
      0.88 +
      Math.sin(t * 7.3) * 0.06 +
      Math.sin(t * 13.7 + 1.4) * 0.04 +
      Math.cos(t * 3.1) * 0.03;

    if (lightRef.current) {
      lightRef.current.intensity = lightIntensity * flicker;
    }
    if (haloRef.current) {
      haloRef.current.material.opacity = 0.52 * flicker;
    }
    if (coreRef.current) {
      const s = 0.94 + flicker * 0.12;
      coreRef.current.scale.set(s, s, s);
    }
  });

  // In native GLB, lantern glass sits toward -Z relative to mounting bracket
  const flameLocalPos: [number, number, number] = [0, 0.02, -0.34];

  return (
    <group position={position} rotation={rotation} name="wall_lantern">
      <primitive object={cloned} scale={scale} />
      {/* Warm inner candle core */}
      <mesh ref={coreRef} position={flameLocalPos}>
        <sphereGeometry args={[0.085, 10, 10]} />
        <meshBasicMaterial color={[2.8, 1.55, 0.55]} toneMapped={false} />
      </mesh>
      {/* Atmospheric warm halo */}
      <sprite ref={haloRef} position={flameLocalPos} scale={[1.85, 1.85, 1]}>
        <spriteMaterial
          map={glowTex}
          color={PALETTE.lanternGlow}
          transparent
          opacity={0.52}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      {withLight && (
        <pointLight
          ref={lightRef}
          position={[0, 0.04, -0.58]}
          color={PALETTE.lanternFlame}
          intensity={lightIntensity}
          distance={lightDistance}
          decay={1.85}
          castShadow={false}
        />
      )}
    </group>
  );
}
