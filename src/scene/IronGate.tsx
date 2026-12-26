import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MODEL_PATHS, TIMELINE, WORLD } from '../config/sceneConfig';
import { buildHingedIronGate } from '../utils/gateSplitter';
import { createGothicStoneTextures } from '../utils/proceduralTextures';
import { smoothstep } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';
import { WallLantern } from './Lanterns';

interface IronGateProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  enableShadows: boolean;
}

/**
 * Colossal double-leaf gothic wrought-iron gate flanked by weathered stone piers,
 * medieval wall-mounted lanterns, and perimeter cemetery iron fencing.
 * Both leaves swing smoothly inward into the cemetery as the motorcycle approaches.
 */
export function IronGate({ scrollStateRef, enableShadows }: IronGateProps) {
  const { scene } = useGLTF(MODEL_PATHS.gate);
  const leftPivotRef = useRef<THREE.Group>(null);
  const rightPivotRef = useRef<THREE.Group>(null);

  const stoneTex = useMemo(() => createGothicStoneTextures(2, 4), []);

  const gateData = useMemo(
    () => buildHingedIronGate(scene, WORLD.gateWidth),
    [scene]
  );

  useEffect(() => {
    return () => {
      gateData.dispose();
      stoneTex.dispose();
    };
  }, [gateData, stoneTex]);

  // Procedural wrought-iron perimeter fence segments stretching left & right from gate piers
  const fenceBays = useMemo(() => {
    const bays: Array<{ x: number; key: string }> = [];
    const startOffset = WORLD.gatePillarOffset + 4.4;
    for (let i = 0; i < 6; i++) {
      const dist = startOffset + i * 6.8;
      bays.push({ x: -dist, key: `L_${i}` });
      bays.push({ x: dist, key: `R_${i}` });
    }
    return bays;
  }, []);

  const picketOffsets = useMemo(() => {
    const arr: number[] = [];
    for (let x = -2.85; x <= 2.86; x += 0.38) arr.push(x);
    return arr;
  }, []);

  useFrame(() => {
    const p = scrollStateRef.current.smoothProgress;
    // Smooth eased inward swing, completely reversible when scrolling backward
    const openT = smoothstep(TIMELINE.gateOpenStart, TIMELINE.gateOpenEnd, p);
    const maxAngle = 1.44; // ~82.5° wide inward opening

    if (leftPivotRef.current) {
      leftPivotRef.current.rotation.y = openT * maxAngle;
    }
    if (rightPivotRef.current) {
      rightPivotRef.current.rotation.y = -openT * maxAngle;
    }
  });

  const pillarX = WORLD.gatePillarOffset;
  const pillarH = WORLD.gatePillarHeight;

  const StonePillar = ({ x, side }: { x: number; side: 'left' | 'right' }) => (
    <group position={[x, 0, WORLD.gateZ]} name={`gate_pillar_${side}`}>
      {/* Heavy plinth base */}
      <mesh position={[0, 0.65, 0]} castShadow={enableShadows} receiveShadow={enableShadows}>
        <boxGeometry args={[2.1, 1.3, 2.1]} />
        <meshStandardMaterial
          map={stoneTex.map}
          roughnessMap={stoneTex.roughnessMap}
          bumpMap={stoneTex.bumpMap}
          bumpScale={0.1}
          roughness={0.86}
          metalness={0.05}
        />
      </mesh>
      {/* Main stone shaft */}
      <mesh position={[0, pillarH * 0.5, 0]} castShadow={enableShadows} receiveShadow={enableShadows}>
        <boxGeometry args={[1.65, pillarH, 1.65]} />
        <meshStandardMaterial
          map={stoneTex.map}
          roughnessMap={stoneTex.roughnessMap}
          bumpMap={stoneTex.bumpMap}
          bumpScale={0.14}
          roughness={0.88}
          metalness={0.05}
        />
      </mesh>
      {/* Stepped gothic cornice cap */}
      <mesh position={[0, pillarH + 0.28, 0]} castShadow={enableShadows} receiveShadow={enableShadows}>
        <boxGeometry args={[2.15, 0.55, 2.15]} />
        <meshStandardMaterial color="#2c333d" roughness={0.82} metalness={0.08} />
      </mesh>
      <mesh position={[0, pillarH + 0.72, 0]} castShadow={enableShadows} receiveShadow={enableShadows}>
        <boxGeometry args={[1.75, 0.36, 1.75]} />
        <meshStandardMaterial color="#252b34" roughness={0.84} metalness={0.06} />
      </mesh>
      {/* Pyramid finial cap */}
      <mesh position={[0, pillarH + 1.55, 0]} rotation={[0, Math.PI / 4, 0]} castShadow={enableShadows}>
        <coneGeometry args={[1.05, 1.35, 4]} />
        <meshStandardMaterial color="#2b313a" roughness={0.82} metalness={0.1} />
      </mesh>
      {/* Mounted medieval iron lantern facing approaching motorcycle (+Z) */}
      <WallLantern
        position={[0, 4.35, 0.85]}
        rotation={[0, Math.PI, 0]}
        scale={0.028}
        withLight
        lightIntensity={28}
        lightDistance={22}
        flickerOffset={side === 'left' ? 0.3 : 2.9}
      />
      {/* Subtle secondary lantern facing into the cemetery (-Z) */}
      <WallLantern
        position={[0, 4.35, -0.85]}
        rotation={[0, 0, 0]}
        scale={0.026}
        withLight={false}
        flickerOffset={side === 'left' ? 1.4 : 4.2}
      />
    </group>
  );

  return (
    <group name="colossal_iron_gate">
      {/* Left & Right Hinged Gate Leaves */}
      <group
        ref={leftPivotRef}
        position={[gateData.leftHingeX, 0.06, WORLD.gateZ]}
      >
        <primitive object={gateData.leftLeaf} />
      </group>
      <group
        ref={rightPivotRef}
        position={[gateData.rightHingeX, 0.06, WORLD.gateZ]}
      >
        <primitive object={gateData.rightLeaf} />
      </group>

      {/* Twin Monumental Stone Gate Piers */}
      <StonePillar x={-pillarX} side="left" />
      <StonePillar x={pillarX} side="right" />

      {/* Subtle wrought-iron arch plaque crest high above opening (kept stationary on pillars) */}
      <mesh position={[0, pillarH + 0.15, WORLD.gateZ]} castShadow={enableShadows}>
        <torusGeometry args={[pillarX, 0.12, 8, 48, Math.PI]} />
        <meshStandardMaterial color="#1f242c" metalness={0.86} roughness={0.44} />
      </mesh>

      {/* Flanking gothic stone walls & iron picket fences extending into forest */}
      {fenceBays.map((bay) => (
        <group key={bay.key} position={[bay.x, 0, WORLD.gateZ]}>
          {/* Low stone wall base */}
          <mesh position={[0, 0.72, 0]} receiveShadow={enableShadows} castShadow={enableShadows}>
            <boxGeometry args={[6.4, 1.5, 0.78]} />
            <meshStandardMaterial
              map={stoneTex.map}
              roughnessMap={stoneTex.roughnessMap}
              roughness={0.9}
              metalness={0.04}
            />
          </mesh>
          {/* Horizontal iron rails */}
          <mesh position={[0, 2.0, 0]}>
            <boxGeometry args={[6.4, 0.1, 0.12]} />
            <meshStandardMaterial color="#1d2229" metalness={0.84} roughness={0.46} />
          </mesh>
          <mesh position={[0, 4.15, 0]}>
            <boxGeometry args={[6.4, 0.12, 0.12]} />
            <meshStandardMaterial color="#1d2229" metalness={0.84} roughness={0.46} />
          </mesh>
          {/* Vertical iron spears */}
          {picketOffsets.map((px, idx) => (
            <mesh key={idx} position={[px, 3.05, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 3.2, 5]} />
              <meshStandardMaterial color="#1c2128" metalness={0.85} roughness={0.42} />
            </mesh>
          ))}
          {/* Intermediate small stone fence pier */}
          <mesh position={[bay.x < 0 ? -3.4 : 3.4, 2.25, 0]} castShadow={enableShadows} receiveShadow={enableShadows}>
            <boxGeometry args={[0.92, 4.6, 0.92]} />
            <meshStandardMaterial
              map={stoneTex.map}
              roughnessMap={stoneTex.roughnessMap}
              roughness={0.88}
              metalness={0.05}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
