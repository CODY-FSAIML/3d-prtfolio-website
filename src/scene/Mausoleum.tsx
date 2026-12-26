import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MODEL_PATHS, PALETTE, WORLD } from '../config/sceneConfig';
import { createGlowDiscTexture, createGothicStoneTextures } from '../utils/proceduralTextures';
import { WallLantern } from './Lanterns';

interface MausoleumProps {
  enableShadows: boolean;
}

/**
 * Monumental gothic mausoleum destination perched on a stepped ashlar stone
 * terrace at the crest of the winding cemetery road. Illuminated by warm amber
 * crypt light spilling through its arched doorway, flanked by flickering braziers
 * and medieval wall lanterns against the giant backlit supermoon.
 */
export function Mausoleum({ enableShadows }: MausoleumProps) {
  const { scene } = useGLTF(MODEL_PATHS.mausoleum);
  const cryptLightRef = useRef<THREE.PointLight>(null);
  const brazierLeftRef = useRef<THREE.PointLight>(null);
  const brazierRightRef = useRef<THREE.PointLight>(null);
  const flameLeftRef = useRef<THREE.Sprite>(null);
  const flameRightRef = useRef<THREE.Sprite>(null);

  const stoneTex = useMemo(() => createGothicStoneTextures(4, 2), []);
  const flameTex = useMemo(
    () => createGlowDiscTexture('rgba(255, 200, 120, 0.92)', 'rgba(255, 78, 22, 0)'),
    []
  );

  const prepared = useMemo(() => {
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    box.getCenter(center);

    // Center X/Z cleanly and seat base right on y = 0
    clone.position.set(-center.x, -box.min.y, -center.z);

    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = enableShadows;
        obj.receiveShadow = enableShadows;
        const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (srcMat instanceof THREE.MeshStandardMaterial) {
          const m = srcMat.clone();
          m.roughness = 0.86;
          m.metalness = 0.08;
          m.color.multiplyScalar(0.92);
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
    const t = clock.getElapsedTime();
    const f1 = 0.9 + Math.sin(t * 6.4) * 0.08 + Math.cos(t * 11.1) * 0.04;
    const f2 = 0.9 + Math.sin(t * 5.8 + 1.9) * 0.08 + Math.cos(t * 12.7) * 0.05;
    if (cryptLightRef.current) cryptLightRef.current.intensity = 42 * (0.94 + Math.sin(t * 2.2) * 0.05);
    if (brazierLeftRef.current) brazierLeftRef.current.intensity = 22 * f1;
    if (brazierRightRef.current) brazierRightRef.current.intensity = 22 * f2;
    if (flameLeftRef.current) {
      flameLeftRef.current.scale.set(2.3 * f1, 2.9 * f1, 1);
    }
    if (flameRightRef.current) {
      flameRightRef.current.scale.set(2.3 * f2, 2.9 * f2, 1);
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
    <group position={[x, 0.35, 8.6]}>
      {/* Stone pedestal */}
      <mesh position={[0, 0.85, 0]} castShadow={enableShadows} receiveShadow={enableShadows}>
        <boxGeometry args={[1.05, 1.7, 1.05]} />
        <meshStandardMaterial
          map={stoneTex.map}
          roughnessMap={stoneTex.roughnessMap}
          roughness={0.86}
        />
      </mesh>
      {/* Iron fire bowl */}
      <mesh position={[0, 1.92, 0]} castShadow={enableShadows}>
        <cylinderGeometry args={[0.68, 0.32, 0.48, 8]} />
        <meshStandardMaterial color="#1d2229" metalness={0.86} roughness={0.42} />
      </mesh>
      {/* Glowing ember bed */}
      <mesh position={[0, 2.16, 0]}>
        <sphereGeometry args={[0.34, 10, 8]} />
        <meshBasicMaterial color={[2.8, 1.2, 0.32]} toneMapped={false} />
      </mesh>
      {/* Flickering volumetric flame sprite */}
      <sprite ref={flameRef} position={[0, 2.85, 0]} scale={[2.3, 2.9, 1]}>
        <spriteMaterial
          map={flameTex}
          color="#ff9340"
          transparent
          opacity={0.78}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <pointLight
        ref={lightRef}
        position={[0, 3.0, 0]}
        color={PALETTE.lanternFlame}
        intensity={22}
        distance={20}
        decay={1.8}
      />
    </group>
  );

  return (
    <group
      position={[WORLD.mausoleumPos.x, WORLD.mausoleumPos.y - 0.1, WORLD.mausoleumPos.z]}
      name="monumental_mausoleum"
    >
      {/* Raised stepped gothic stone terrace */}
      <mesh position={[0, 0.25, 1.5]} receiveShadow={enableShadows} castShadow={enableShadows}>
        <boxGeometry args={[20.5, 0.55, 18.0]} />
        <meshStandardMaterial
          map={stoneTex.map}
          roughnessMap={stoneTex.roughnessMap}
          bumpMap={stoneTex.bumpMap}
          bumpScale={0.12}
          roughness={0.88}
        />
      </mesh>
      <mesh position={[0, 0.62, 0.6]} receiveShadow={enableShadows} castShadow={enableShadows}>
        <boxGeometry args={[17.2, 0.35, 13.8]} />
        <meshStandardMaterial
          map={stoneTex.map}
          roughnessMap={stoneTex.roughnessMap}
          roughness={0.86}
        />
      </mesh>
      {/* Front wide approach steps */}
      <mesh position={[0, 0.16, 10.9]} receiveShadow={enableShadows}>
        <boxGeometry args={[9.5, 0.32, 1.5]} />
        <meshStandardMaterial color="#272e36" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.38, 10.1]} receiveShadow={enableShadows}>
        <boxGeometry args={[8.8, 0.24, 1.1]} />
        <meshStandardMaterial color="#2a313a" roughness={0.9} />
      </mesh>

      {/* Scaled Hero Mausoleum GLB */}
      <group position={[0, 0.78, 0]} scale={WORLD.mausoleumScale}>
        <primitive object={prepared} />
      </group>

      {/* Eerie warm amber sanctuary glow spilling from the mausoleum doorway */}
      <pointLight
        ref={cryptLightRef}
        position={[0, 4.4, 5.4]}
        color={PALETTE.cryptGlow}
        intensity={42}
        distance={28}
        decay={1.65}
      />
      {/* Cool moonlit rim accent carving out upper gothic spire */}
      <pointLight
        position={[0, 19.5, -6.5]}
        color="#8bb8f0"
        intensity={55}
        distance={38}
        decay={1.5}
      />

      {/* Flanking iron fire braziers */}
      <Brazier x={-5.8} lightRef={brazierLeftRef} flameRef={flameLeftRef} />
      <Brazier x={5.8} lightRef={brazierRightRef} flameRef={flameRightRef} />

      {/* Wall-mounted medieval lanterns flanking the main stone entrance */}
      <WallLantern position={[-6.4, 4.8, 4.9]} rotation={[0, Math.PI, 0]} scale={0.032} flickerOffset={0.7} />
      <WallLantern position={[6.4, 4.8, 4.9]} rotation={[0, Math.PI, 0]} scale={0.032} flickerOffset={2.2} />
    </group>
  );
}
