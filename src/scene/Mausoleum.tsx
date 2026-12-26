import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MODEL_PATHS, PALETTE, WORLD } from '../config/sceneConfig';
import { createGlowDiscTexture, createGothicStoneTextures } from '../utils/proceduralTextures';
import { smoothstep } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';
import { WallLantern } from './Lanterns';

interface MausoleumProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  enableShadows: boolean;
}

/**
 * Chapter V — Ghost Protocol.
 * Massive weathered gothic mausoleum positioned beside the sweeping approach road.
 * Its arched entrance awakens dynamically with supernatural amber-crimson light
 * and flickering braziers as the riderless motorcycle draws near.
 */
export function Mausoleum({ scrollStateRef, enableShadows }: MausoleumProps) {
  const { scene } = useGLTF(MODEL_PATHS.mausoleum);
  const groupRef = useRef<THREE.Group>(null);
  const cryptLightRef = useRef<THREE.PointLight>(null);
  const cryptPlaneMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const brazierLeftRef = useRef<THREE.PointLight>(null);
  const brazierRightRef = useRef<THREE.PointLight>(null);
  const flameLeftRef = useRef<THREE.Sprite>(null);
  const flameRightRef = useRef<THREE.Sprite>(null);

  const stoneTex = useMemo(() => createGothicStoneTextures(4, 2), []);
  const flameTex = useMemo(
    () => createGlowDiscTexture('rgba(255, 198, 128, 0.92)', 'rgba(185, 58, 28, 0)'),
    []
  );

  const prepared = useMemo(() => {
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    box.getCenter(center);
    clone.position.set(-center.x, -box.min.y, -center.z);

    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = enableShadows;
        obj.receiveShadow = enableShadows;
        const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (srcMat instanceof THREE.MeshStandardMaterial) {
          const m = srcMat.clone();
          m.roughness = 0.87;
          m.metalness = 0.08;
          m.color.set('#969492');
          obj.material = m;
        }
      }
    });
    return clone;
  }, [scene, enableShadows]);

  useEffect(() => {
    return () => {
      stoneTex.dispose();
      flameTex.dispose();
    };
  }, [stoneTex, flameTex]);

  useFrame(({ clock }) => {
    const p = scrollStateRef.current.smoothProgress;
    if (groupRef.current) {
      groupRef.current.visible = p > 0.44;
    }
    if (p <= 0.44) return;

    const t = clock.getElapsedTime();
    const awaken = smoothstep(0.62, 0.78, p);
    const f1 = 0.9 + Math.sin(t * 6.4) * 0.08 + Math.cos(t * 11.1) * 0.04;
    const f2 = 0.9 + Math.sin(t * 5.8 + 1.9) * 0.08 + Math.cos(t * 12.7) * 0.05;

    if (cryptLightRef.current) {
      cryptLightRef.current.intensity = (6 + awaken * 56) * (0.94 + Math.sin(t * 2.1) * 0.06);
    }
    if (cryptPlaneMatRef.current) {
      cryptPlaneMatRef.current.opacity = 0.08 + awaken * 0.56;
    }
    if (brazierLeftRef.current) brazierLeftRef.current.intensity = 24 * awaken * f1;
    if (brazierRightRef.current) brazierRightRef.current.intensity = 24 * awaken * f2;
    if (flameLeftRef.current) {
      flameLeftRef.current.scale.set(2.3 * f1 * Math.max(0.2, awaken), 2.9 * f1 * Math.max(0.2, awaken), 1);
      flameLeftRef.current.material.opacity = 0.78 * awaken;
    }
    if (flameRightRef.current) {
      flameRightRef.current.scale.set(2.3 * f2 * Math.max(0.2, awaken), 2.9 * f2 * Math.max(0.2, awaken), 1);
      flameRightRef.current.material.opacity = 0.78 * awaken;
    }
  });

  const Brazier = ({
    x,
    lightRef,
    flameRef,
  }: {
    x: number;
    lightRef: React.RefObject<THREE.PointLight | null>;
    flameRef: React.RefObject<THREE.Sprite | null>;
  }) => (
    <group position={[x, 0.35, 9.2]}>
      <mesh position={[0, 0.85, 0]} castShadow={enableShadows} receiveShadow={enableShadows}>
        <boxGeometry args={[1.05, 1.7, 1.05]} />
        <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} roughness={0.86} />
      </mesh>
      <mesh position={[0, 1.92, 0]}>
        <cylinderGeometry args={[0.68, 0.32, 0.48, 8]} />
        <meshStandardMaterial color="#1d1f23" metalness={0.85} roughness={0.44} />
      </mesh>
      <mesh position={[0, 2.16, 0]}>
        <sphereGeometry args={[0.32, 10, 8]} />
        <meshBasicMaterial color={[2.5, 1.1, 0.32]} toneMapped={false} />
      </mesh>
      <sprite ref={flameRef} position={[0, 2.85, 0]} scale={[2.3, 2.9, 1]}>
        <spriteMaterial
          map={flameTex}
          color="#e88a3e"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <pointLight
        ref={lightRef}
        position={[0, 3.0, 0]}
        color={PALETTE.lanternFlame}
        intensity={0}
        distance={22}
        decay={1.8}
      />
    </group>
  );

  return (
    <group
      ref={groupRef}
      position={[WORLD.mausoleumPos.x, WORLD.mausoleumPos.y - 0.1, WORLD.mausoleumPos.z]}
      rotation={[0, 0.46, 0]}
      name="monumental_mausoleum"
    >
      {/* Stepped ashlar terrace */}
      <mesh position={[0, 0.25, 1.5]} receiveShadow={enableShadows} castShadow={enableShadows}>
        <boxGeometry args={[21.5, 0.55, 19.0]} />
        <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} bumpMap={stoneTex.bumpMap} bumpScale={0.14} roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.62, 0.6]} receiveShadow={enableShadows} castShadow={enableShadows}>
        <boxGeometry args={[18.2, 0.35, 14.5]} />
        <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} roughness={0.86} />
      </mesh>

      {/* Scaled Hero Mausoleum */}
      <group position={[0, 0.78, 0]} scale={WORLD.mausoleumScale}>
        <primitive object={prepared} />
      </group>

      {/* Awakening supernatural crypt doorway glow veil */}
      <mesh position={[0, 3.6, 5.15]}>
        <planeGeometry args={[2.8, 5.2]} />
        <meshBasicMaterial
          ref={cryptPlaneMatRef}
          map={flameTex}
          color="#d94e32"
          transparent
          opacity={0.08}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      <pointLight
        ref={cryptLightRef}
        position={[0, 4.4, 6.2]}
        color={PALETTE.cryptAmber}
        intensity={12}
        distance={32}
        decay={1.6}
      />

      <Brazier x={-6.0} lightRef={brazierLeftRef} flameRef={flameLeftRef} />
      <Brazier x={6.0} lightRef={brazierRightRef} flameRef={flameRightRef} />

      <WallLantern position={[-6.8, 4.9, 5.2]} rotation={[0, Math.PI, 0]} scale={0.032} flickerOffset={0.7} />
      <WallLantern position={[6.8, 4.9, 5.2]} rotation={[0, Math.PI, 0]} scale={0.032} flickerOffset={2.2} />
    </group>
  );
}
